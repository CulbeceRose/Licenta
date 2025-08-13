import os
import base64
import logging
import cv2
import numpy as np
import torch
from flask import Blueprint, request, jsonify
from insightface.app import FaceAnalysis
from scipy.spatial.distance import cosine
from sklearn.cluster import DBSCAN

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
DEVICE = 'cuda' if torch.cuda.is_available() else 'cpu'
MAX_IMAGE_RESIZE = 800  
DEFAULT_THRESHOLD = 0.6
editall = Blueprint('editall', __name__)


def resize_image(image: np.ndarray, max_size: int) -> np.ndarray:
    h, w = image.shape[:2]
    if max(h, w) > max_size:
        scale = max_size / max(h, w)
        return cv2.resize(image, (int(w * scale), int(h * scale)))
    return image

def encode_image(img: np.ndarray) -> str:
    if img.dtype != np.uint8:
        img = img.astype(np.uint8)
    if len(img.shape) == 3 and img.shape[2] == 3:
        img = cv2.cvtColor(img, cv2.COLOR_RGB2BGR)
    
    _, buf = cv2.imencode('.jpg', img)
    return base64.b64encode(buf).decode('utf-8')

def draw_bounding_boxes(image: np.ndarray, bboxes: list) -> np.ndarray:
    image_with_boxes = image.copy()
    for bbox in bboxes:
        x1, y1, x2, y2 = map(int, bbox)
        cv2.rectangle(image_with_boxes, (x1, y1), (x2, y2), (255, 0, 0), 2)
    return image_with_boxes


class FaceAnalysisService:
    def __init__(self):
        script_dir = os.path.dirname(os.path.abspath(__file__))
        project_root = os.path.join(script_dir, '..')
        self.model_root = os.path.join(project_root, '.insightface')
        logging.info(f"Calea finală calculată pentru modele este: {self.model_root}")
        self.analyzer = self._load_model()

    def _load_model(self):
        try:
            app = FaceAnalysis(name='antelopev2', root=self.model_root, providers=['CUDAExecutionProvider' if DEVICE == 'cuda' else 'CPUExecutionProvider'])
            app.prepare(ctx_id=0 if DEVICE == 'cuda' else -1)
            logging.info("Modelul a fost încărcat cu succes în serviciu.")
            return app
        except Exception as e:
            logging.error(f"EROARE CRITICĂ la încărcarea modelului: {e}", exc_info=True)
            raise

    def extract_faces(self, files):
        all_faces, original_images = [], []
        for idx, f in enumerate(files):
            data = cv2.imdecode(np.frombuffer(f.read(), np.uint8), cv2.IMREAD_COLOR)
            if data is None:
                original_images.append(None)
                continue
            
            img_rgb = cv2.cvtColor(resize_image(data, MAX_IMAGE_RESIZE), cv2.COLOR_BGR2RGB)
            original_images.append(img_rgb)
            
            results = self.analyzer.get(img_rgb)
            
            if results:
                for res in results:
                    if res.bbox is not None and res.embedding is not None:
                        x1, y1, x2, y2 = map(int, res.bbox)
                        all_faces.append({'origin_idx': idx, 'bbox': [x1, y1, x2, y2], 'embedding': res.embedding})
        
        return all_faces, original_images

face_service = FaceAnalysisService()

@editall.route('/upload-faces', methods=['POST'])
def upload_faces_endpoint():
    files = request.files.getlist('images')
    if not files:
        return jsonify({'message': 'Nu au fost trimise imagini.'}), 400
    
    all_faces, original_images = face_service.extract_faces(files)
    
    final_result_as_object = {}
    indices_with_faces = set()

    if all_faces:
        indices_with_faces = {face['origin_idx'] for face in all_faces}
        embeddings = np.array([face['embedding'] for face in all_faces])
        
        clusterer = DBSCAN(metric='cosine', eps=0.6, min_samples=2, n_jobs=-1)
        clusterer.fit(embeddings)
        labels = clusterer.labels_
        
        grouped_faces = {}
        for i, label in enumerate(labels):
            if label not in grouped_faces: grouped_faces[label] = []
            grouped_faces[label].append(all_faces[i])
        
        sorted_labels = sorted(grouped_faces.keys(), key=lambda x: (x == -1, x))
        
        for label in sorted_labels:
            person_group = grouped_faces[label]
            group_name = f"Persoana {label + 1}" if label != -1 else "Fețe neidentificate"
            
            images_data_for_group = []
            faces_by_image_index = {}
            for face in person_group:
                idx = face['origin_idx']
                if idx not in faces_by_image_index: faces_by_image_index[idx] = []
                faces_by_image_index[idx].append(face['bbox'])

            for idx, bboxes in faces_by_image_index.items():
                raw_image = original_images[idx]
                image_with_boxes = draw_bounding_boxes(raw_image, bboxes)
                
                images_data_for_group.append({
                    'full': encode_image(image_with_boxes),
                    'bboxes': bboxes
                })

            final_result_as_object[group_name] = images_data_for_group

    landscape_data = []
    for idx, img in enumerate(original_images):
        if img is not None and idx not in indices_with_faces:
            landscape_data.append({
                'full': encode_image(img),
                'bboxes': []
            })
    
    if landscape_data:
        final_result_as_object['Peisaje'] = landscape_data

    if not final_result_as_object:
        return jsonify({'message': 'Nu au fost detectate fețe sau peisaje valide în imaginile trimise.'}), 200

    return jsonify({'data': final_result_as_object})
import os
import base64
import time
from flask import Blueprint, request, jsonify, current_app
from flask_login import login_required, current_user
from .models import ImagesEdited
from . import db


img = Blueprint('images', __name__)

@img.route('/save-image', methods=['POST'])
@login_required
def save_image():
    data = request.get_json()
    image_data = data.get('imageData') 
    print("Primit imageData:", image_data[:30], "...")  

    if not image_data:
        print("NU am primit date imagine!")
        return jsonify({"error": "No image data provided."}), 400

    if "," in image_data:
        header, image_data = image_data.split(",", 1)
        print("Header extras:", header)

    try:
        image_bytes = base64.b64decode(image_data)
        print("Imagine decodată, bytes:", len(image_bytes))
    except Exception as e:
        print("Eroare la decodare:", e)
        return jsonify({"error": "Invalid image data"}), 400

    filename = f"user_{current_user.id}_{int(time.time())}.png"
    upload_folder = os.path.join(current_app.root_path, 'static', 'uploads')
    os.makedirs(upload_folder, exist_ok=True)
    file_path = os.path.join(upload_folder, filename)

    with open(file_path, "wb") as f:
        f.write(image_bytes)
    print("Imagine salvată pe disc la:", file_path)

    relative_file_path = f"/static/uploads/{filename}"
    new_image = ImagesEdited(image_path=relative_file_path, user_id=current_user.id)
    db.session.add(new_image)
    db.session.commit()
    print("Imagine salvată în baza de date cu id:", new_image.id)

    return jsonify({"message": "Image saved successfully!", "imagePath": relative_file_path}), 201
@img.route('/get-images', methods=['GET'])
@login_required
def get_images():
    images = ImagesEdited.query.filter_by(user_id=current_user.id).all()
    images_data = [
        {"id": img.id, "imagePath": img.image_path, "date": img.date_created.isoformat()}
        for img in images
    ]
    return jsonify({"images": images_data}), 200

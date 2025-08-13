from flask import Blueprint, current_app, request, jsonify
from flask_login import login_required, current_user
from . import db
from .models import SavedFolder, SavedImage
import base64
import os
from werkzeug.utils import secure_filename

saveFolder = Blueprint('saveFolder', __name__)

@saveFolder.route('/save-folder', methods=['POST'])
@login_required
def save_folder():
    data = request.get_json()
    folder_name = data.get('folderName')
    images = data.get('images') 

    if not folder_name or not images:
        return jsonify({'error': 'Folder name and images required'}), 400

    folder = SavedFolder(name=folder_name, user_id=current_user.id)
    db.session.add(folder)
    db.session.flush()  

    upload_folder = os.path.join(current_app.root_path, 'static', 'uploads')
    if not os.path.exists(upload_folder):
        os.makedirs(upload_folder)

    for idx, img_base64 in enumerate(images):
        if ',' in img_base64:
            img_base64 = img_base64.split(',')[1]
        try:
            image_data = base64.b64decode(img_base64)
        except Exception:
            continue  

        filename = secure_filename(f"{current_user.id}_{folder.id}_{idx}.jpg")
        save_path = os.path.join(upload_folder, filename)

        with open(save_path, "wb") as f:
            f.write(image_data)

        img = SavedImage(image_path=f"/static/uploads/{filename}", folder_id=folder.id)
        db.session.add(img)

    db.session.commit()
    return jsonify({'success': True, 'folder_id': folder.id})

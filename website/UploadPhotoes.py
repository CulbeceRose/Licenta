from flask import Blueprint, request, jsonify, current_app
from flask_login import login_required, current_user
from .models import SavedImage, SavedFolder, db
import os
from werkzeug.utils import secure_filename

upload_photos = Blueprint('upload_photos', __name__)

@upload_photos.route('/upload-photo-to-folder/<int:folder_id>', methods=['POST'])
@login_required
def upload_photo_to_folder(folder_id):
    folder = SavedFolder.query.get(folder_id)
    if not folder or folder.user_id != current_user.id:
        return jsonify({"success": False, "error": "Folder not found or no access"}), 403

    if 'image' not in request.files:
        return jsonify({"success": False, "error": "No file"}), 400

    file = request.files['image']
    filename = secure_filename(file.filename)
    upload_folder = os.path.join(current_app.root_path, 'static', 'uploads')
    if not os.path.exists(upload_folder):
        os.makedirs(upload_folder)
    save_path = os.path.join(upload_folder, filename)
    file.save(save_path)

    img = SavedImage(image_path=f"/static/uploads/{filename}", folder_id=folder_id)
    db.session.add(img)
    db.session.commit()
    return jsonify({"success": True, "image_path": f"/static/uploads/{filename}"})

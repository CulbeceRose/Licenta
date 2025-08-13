from flask import Blueprint, jsonify
from flask_login import login_required
from .models import SavedImage

selectPhotoes = Blueprint('selectPhotoes', __name__)

@selectPhotoes.route('/get-folder-images/<int:folder_id>', methods=['GET'])
@login_required
def get_folder_images(folder_id):
    images = SavedImage.query.filter_by(folder_id=folder_id).all()
    photos = []
    for img in images:
        photos.append({
            "id": img.id,
            "image_path": img.image_path,
            "date_added": img.date_added.strftime('%Y-%m-%d %H:%M'),
        })
    return jsonify({"photos": photos})

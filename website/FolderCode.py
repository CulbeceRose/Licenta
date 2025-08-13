from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from .models import SavedFolder, ShareCode, SavedImage, db

share_bp = Blueprint('share', __name__)

@share_bp.route('/generate-share-code', methods=['POST'])
@login_required
def generate_share_code():
    data = request.get_json()
    folder_ids = data.get('folderIds')
    if not folder_ids or not isinstance(folder_ids, list):
        return jsonify({"error": "Lista de albume nu este corecta!"}), 400

    folders = SavedFolder.query.filter(SavedFolder.id.in_(folder_ids), SavedFolder.user_id==current_user.id).all()
    if not folders:
        return jsonify({"error": "Albumele nu au fost gasite!"}), 404

    code = ShareCode.generate_unique_code()
    share_code = ShareCode(code=code, user_id=current_user.id)
    share_code.folders = folders

    db.session.add(share_code)
    db.session.commit()

    return jsonify({"success": True, "shareCode": code})

@share_bp.route('/get-albums-by-code/<string:code>', methods=['GET'])
@login_required
def get_albums_by_code_with_images(code):
    share_code = ShareCode.query.filter_by(code=code).first()
    if not share_code:
        return jsonify({"error": "Codul inserat nu este valid! Se asteapta un cod existent!"}), 404

    albums = []
    for folder in share_code.folders:
        images = SavedImage.query.filter_by(folder_id=folder.id).all()
        photos = []
        for img in images:
            photos.append({
                "id": img.id,
                "image_path": img.image_path,
                "date_added": img.date_added.strftime('%Y-%m-%d %H:%M'),
            })
        albums.append({
            "id": folder.id,
            "name": folder.name,
            "date_created": folder.date_created.strftime('%Y-%m-%d %H:%M'),
            "photos": photos
        })

    return jsonify({"albums": albums})

from flask import Blueprint, jsonify
from flask_login import login_required, current_user
from .models import SavedFolder

selectFolder = Blueprint('selectFolder', __name__)

@selectFolder.route('/get-saved-albums', methods=['GET'])
@login_required
def get_saved_albums():
    folders = SavedFolder.query.filter_by(user_id=current_user.id).all()
    albums = []
    for folder in folders:
        albums.append({
            "id": folder.id,
            "name": folder.name,
            "date_created": folder.date_created.strftime('%Y-%m-%d %H:%M'),
        })
    return jsonify({"albums": albums})

from flask import Blueprint, jsonify, request
from flask_login import login_required, current_user
from .models import SavedFolder, db

delete_album_bp = Blueprint('delete_album', __name__)

@delete_album_bp.route('/delete-album/<int:album_id>', methods=['DELETE'])
@login_required
def delete_album(album_id):
    album = SavedFolder.query.get(album_id)
    if not album or album.user_id != current_user.id:
        return jsonify({'success': False, 'error': 'Albumul nu există sau nu ai acces'}), 403

    db.session.delete(album)
    db.session.commit()
    return jsonify({'success': True})


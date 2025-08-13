from . import db
from flask_login import UserMixin
from datetime import datetime
import string
import random

class ImagesEdited(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    image_path = db.Column(db.String(200), nullable=False)  # calea fișierului salvat
    date_created = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

class User(db.Model, UserMixin):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(150), unique=True)
    password = db.Column(db.String(150))
    first_name = db.Column(db.String(100))
    # Relația one-to-many cu imaginile editate
    images_edited = db.relationship('ImagesEdited', backref='owner', lazy=True)

class SavedFolder(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)  # Numele folderului
    date_created = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    # Relație one-to-many cu imaginile din folder
    images = db.relationship('SavedImage', backref='folder',  cascade="all, delete-orphan")

class SavedImage(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    image_path = db.Column(db.String(200), nullable=False)
    date_added = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)
    folder_id = db.Column(db.Integer, db.ForeignKey('saved_folder.id'), nullable=False)

# Asociază coduri cu foldere (many-to-many)
sharecode_folder = db.Table(
    'sharecode_folder',
    db.Column('sharecode_id', db.Integer, db.ForeignKey('share_code.id'), primary_key=True),
    db.Column('folder_id', db.Integer, db.ForeignKey('saved_folder.id'), primary_key=True)
)

class ShareCode(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(12), unique=True, nullable=False)
    date_created = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)
    folders = db.relationship('SavedFolder', secondary=sharecode_folder, backref='share_codes')
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

    @staticmethod
    def generate_unique_code(length=12):
        characters = string.ascii_letters + string.digits
        while True:
            code = ''.join(random.choice(characters) for _ in range(length))
            if not ShareCode.query.filter_by(code=code).first():
                return code
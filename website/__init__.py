from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from os import path
from flask_login import LoginManager
from flask_cors import CORS

db = SQLAlchemy()
DB_NAME = "database.db"

def create_app():
    app = Flask(__name__)
    app.config['SECRET_KEY'] = 'secret_key'
    app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{DB_NAME}'
    db.init_app(app)

    from .views import views
    from .auth import auth
    from .images import img as images_blueprint  
    from .EditAll import editall as editall_blueprint
    from .EditPhoto import editphoto as editphoto_blueprint
    from .SaveFolder import saveFolder
    from .SelectFolder import selectFolder
    from .SelectPhotoes import selectPhotoes
    from .UploadPhotoes import upload_photos
    from .FolderCode import share_bp
    #from .ImportAlbum import import_album_bp
    from .DeleteAlbum import delete_album_bp

    app.register_blueprint(views, url_prefix='/')
    app.register_blueprint(auth, url_prefix='/')
    app.register_blueprint(images_blueprint, url_prefix='/')  
    app.register_blueprint(editall_blueprint, url_prefix='/')
    app.register_blueprint(editphoto_blueprint, url_prefix='/') 
    app.register_blueprint(saveFolder, url_prefix = '/')
    app.register_blueprint(selectFolder, url_prefix = '/')
    app.register_blueprint(selectPhotoes, url_prefix = '/')
    app.register_blueprint(upload_photos, url_prefix = '/')
    app.register_blueprint(share_bp, url_prefix = '/')
    app.register_blueprint(delete_album_bp, url_prefix = '/')
    from .models import User, ImagesEdited

    create_database(app)

    login_manager = LoginManager()
    login_manager.login_view = 'auth.login'
    login_manager.init_app(app)

    CORS(app)

    @login_manager.user_loader
    def load_user(id):
        return User.query.get(int(id))

    return app

def create_database(app):
    if not path.exists('website/' + DB_NAME):
        with app.app_context():
            db.create_all()
            print('Database created!')

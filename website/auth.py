from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from flask_login import login_user, login_required, logout_user, current_user
from .models import User
from . import db

auth = Blueprint('auth', __name__)

@auth.route('/login', methods=['POST'])
def login():
    data = request.get_json() if request.is_json else request.form
    email = data.get('email')
    password = data.get('password')

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"error": "Email does not exist."}), 400

    if not check_password_hash(user.password, password):
        return jsonify({"error": "Incorrect password, try again."}), 401

    login_user(user, remember=True)
    return jsonify({"message": "Logged in successfully!"}), 200

@auth.route('/logout', methods=['POST'])
@login_required
def logout():
    logout_user()
    return jsonify({"message": "Logged out successfully!"}), 200

@auth.route('/sign-up', methods=['POST'])
def sign_up():
    data = request.get_json() if request.is_json else request.form
    email = data.get('email')
    first_name = data.get('firstName')
    password1 = data.get('password1')
    password2 = data.get('password2')

    # Validări
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already exists."}), 400
    elif len(email) < 4:
        return jsonify({"error": "Email is too short"}), 400
    elif len(first_name) < 2:
        return jsonify({"error": "First Name can't be null"}), 400
    elif password1 != password2:
        return jsonify({"error": "Passwords do not match"}), 400
    elif len(password1) < 7:
        return jsonify({"error": "Password too short"}), 400

    new_user = User(
        email=email,
        first_name=first_name,
        password=generate_password_hash(password1, method='pbkdf2:sha256')
    )
    db.session.add(new_user)
    db.session.commit()

    login_user(new_user, remember=True)
    return jsonify({"message": "Account created successfully!"}), 201


@auth.route('/delete-account', methods=['DELETE'])
@login_required
def delete_account():
    user = current_user
    db.session.delete(user)
    db.session.commit()
    logout_user()  
    return jsonify({"message": "Account deleted successfully!"}), 200

@auth.route('/current_user', methods=['GET'])
def current_user_route():
    if current_user.is_authenticated:
        return jsonify({
            "id": current_user.id,
            "email": current_user.email,
            "firstName": current_user.first_name
        }), 200
    else:
        return jsonify({"error": "User not authenticated"}), 401
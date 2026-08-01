from flask import Blueprint, request, jsonify
from backend.database import users_col
from bson import ObjectId
from datetime import datetime

user_bp = Blueprint("user", __name__)


def serialize(doc):
    doc["_id"] = str(doc["_id"])
    return doc


@user_bp.route("/profile", methods=["POST"])
def create_profile():
    data = request.json
    required = ["name", "age", "weight", "height", "goal", "experience"]
    for field in required:
        if field not in data:
            return jsonify({"error": f"Missing field: {field}"}), 400

    data["created_at"] = datetime.utcnow().isoformat()
    data["updated_at"] = datetime.utcnow().isoformat()

    result = users_col.insert_one(data)
    data["_id"] = str(result.inserted_id)
    return jsonify({"message": "Profile created", "user": data}), 201


@user_bp.route("/profile/<user_id>", methods=["GET"])
def get_profile(user_id):
    try:
        user = users_col.find_one({"_id": ObjectId(user_id)})
        if not user:
            return jsonify({"error": "User not found"}), 404
        return jsonify(serialize(user)), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 400


@user_bp.route("/profile/<user_id>", methods=["PUT"])
def update_profile(user_id):
    data = request.json
    data["updated_at"] = datetime.utcnow().isoformat()
    try:
        users_col.update_one({"_id": ObjectId(user_id)}, {"$set": data})
        user = users_col.find_one({"_id": ObjectId(user_id)})
        return jsonify({"message": "Profile updated", "user": serialize(user)}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 400


@user_bp.route("/profiles", methods=["GET"])
def list_profiles():
    users = list(users_col.find())
    return jsonify([serialize(u) for u in users]), 200

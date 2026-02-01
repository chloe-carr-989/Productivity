from flask import Blueprint, request, jsonify
from ..models.models import Class
from ..database import db


stats_bp = Blueprint("stats", __name__)

@stats_bp.route("/", methods=["GET"])
def get_classes():
    data = [{"id": c.id, "name": c.name, "description": c.description} for c in Class.query.all()]
    return jsonify(data)

@stats_bp.route("/", methods=["POST"])
def add_class():
    body = request.get_json()
    new_class = Class(name=body.get("name"), description=body.get("description"))
    db.session.add(new_class)
    db.session.commit()
    return jsonify({"message": "class created", "id": new_class.id}), 201

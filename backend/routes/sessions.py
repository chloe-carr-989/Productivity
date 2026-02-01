from flask import Blueprint, request, jsonify
from ..models.models import Session, BreakIdea, TimeLog
from ..database import db
import random
from datetime import datetime



sessions_bp = Blueprint("sessions", __name__)

@sessions_bp.route("/", methods=["GET"])
def get_sessions():
    data = [{"id": s.id, "class_id": s.class_id, "start_time": s.start_time, "end_time": s.end_time} for s in Session.query.all()]
    return jsonify(data)

@sessions_bp.route("/", methods=["POST"])
def start_session():
    body = request.get_json()
    session = Session(class_id=body["class_id"])
    db.session.add(session)
    db.session.commit()
    return jsonify({"message": "session started", "id": session.id}), 201

@sessions_bp.route("/log", methods=["GET", "POST"])
def log_time():
    if request.method == "GET":
        logs = TimeLog.query.order_by(TimeLog.created_at.desc()).all()
        return jsonify([
            {
                "id": l.id,
                "class_name": l.class_name,
                "assignment_name": l.assignment_name,
                "minutes_spent": l.minutes_spent,
                "productive_rating": l.productive_rating,
                "created_at": l.created_at.isoformat()
            } for l in logs
        ])

    if request.method == "POST":
        from datetime import datetime
        body = request.get_json() or {}
        date_str = body.get("date")
        date_obj = datetime.fromisoformat(date_str) if date_str else datetime.utcnow()

        log = TimeLog(
            class_name=body.get("class_name"),
            assignment_name=body.get("assignment_name"),
            minutes_spent=body.get("minutes_spent"),
            productive_rating=body.get("productive_rating"),
            created_at=date_obj,
        )
        db.session.add(log)
        db.session.commit()
        return jsonify({"message": "log added", "id": log.id}), 201


@sessions_bp.route("/log/<int:log_id>", methods=["PUT"])
def update_log(log_id):
    from datetime import datetime
    log = TimeLog.query.get_or_404(log_id)
    body = request.get_json()
    if "class_name" in body:
        log.class_name = body["class_name"]
    if "assignment_name" in body:
        log.assignment_name = body["assignment_name"]
    if "minutes_spent" in body:
        log.minutes_spent = float(body["minutes_spent"])
    if "productive_rating" in body:
        log.productive_rating = int(body["productive_rating"])
    if "date" in body and body["date"]:
        log.created_at = datetime.fromisoformat(body["date"])
    db.session.commit()
    return jsonify({"message": "log updated"})


breaks_bp = Blueprint("breaks", __name__)

@breaks_bp.route("/suggest", methods=["GET"])
def suggest_breaks():
    ideas = BreakIdea.query.all()
    suggestions = random.sample([b.text for b in ideas], 3)
    return jsonify(suggestions)

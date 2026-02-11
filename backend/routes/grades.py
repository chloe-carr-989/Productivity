# grades.py (drop-in)
from flask import Blueprint, request, jsonify
from ..models.models import GradeClass, Assignment
from ..database import db
from datetime import datetime

grades_bp = Blueprint("grades", __name__)

def _parse_date_yyyy_mm_dd(s):
    if not s:
        return None
    try:
        return datetime.strptime(str(s)[:10], "%Y-%m-%d").date()
    except Exception:
        return None

def _assignment_dict(a: Assignment):
    return {
        "id": a.id,
        "name": a.name,
        "type": a.type,
        "due_date": a.due_date.isoformat() if a.due_date else None,
        "score": a.score,
        "percent": a.percent,
        "time_spent": a.time_spent,
        "class_id": a.class_id,
    }

# get all classes
@grades_bp.route("/classes", methods=["GET"])
def get_classes():
    data = [{"id": c.id, "name": c.name} for c in GradeClass.query.order_by(GradeClass.id).all()]
    return jsonify(data)

# add new class
@grades_bp.route("/classes", methods=["POST"])
def add_class():
    body = request.get_json() or {}
    name = (body.get("name") or "").strip()
    if not name:
        return jsonify({"error": "name is required"}), 400

    new_class = GradeClass(name=name)
    db.session.add(new_class)
    db.session.commit()
    # keep your old response keys, but include name so the frontend can use it if desired
    return jsonify({"message": "class added", "id": new_class.id, "name": new_class.name}), 201

# get assignments for a class
@grades_bp.route("/assignments/<int:class_id>", methods=["GET"])
def get_assignments(class_id):
    assignments = (
        Assignment.query.filter_by(class_id=class_id)
        .order_by(Assignment.due_date.desc().nullslast(), Assignment.id.desc())
        .all()
    )
    return jsonify([_assignment_dict(a) for a in assignments])

@grades_bp.route("/assignments/<int:assignment_id>", methods=["PUT"])
def update_assignment(assignment_id):
    a = Assignment.query.get_or_404(assignment_id)
    body = request.get_json() or {}

    # update text fields
    if "name" in body:
        a.name = body.get("name") or a.name
    if "type" in body:
        a.type = body.get("type") or a.type

    # update due_date (accept both "due_date" and legacy "time" just in case)
    if "due_date" in body:
        a.due_date = _parse_date_yyyy_mm_dd(body.get("due_date"))
    elif "time" in body:
        a.due_date = _parse_date_yyyy_mm_dd(body.get("time"))

    # update and recalc percent from score
    if "score" in body:
        a.score = body.get("score") or ""
        percent_value = None

        if "/" in a.score:
            try:
                num, denom = a.score.split("/", 1)
                num, denom = float(num), float(denom)
                if denom != 0:
                    percent_value = round((num / denom) * 100, 2)
            except Exception:
                pass
        elif str(a.score).replace(".", "", 1).isdigit():
            try:
                percent_value = float(a.score)
            except Exception:
                pass

        a.percent = percent_value

    # update other fields
    if "time_spent" in body:
        ts = body.get("time_spent")
        if ts in ("", None):
            a.time_spent = None
        else:
            try:
                a.time_spent = float(ts)
            except ValueError:
                pass

    db.session.commit()
    return jsonify(_assignment_dict(a))

@grades_bp.route("/assignments/<int:class_id>", methods=["POST"])
def add_assignment(class_id):
    body = request.get_json() or {}

    score_str = body.get("score") or ""
    percent_value = None

    # auto-calc percent if score is like "48/50"
    if score_str and "/" in score_str:
        try:
            num, denom = score_str.split("/", 1)
            num, denom = float(num), float(denom)
            if denom != 0:
                percent_value = round((num / denom) * 100, 2)
        except Exception:
            pass
    elif str(score_str).replace(".", "", 1).isdigit():
        try:
            percent_value = float(score_str)
        except Exception:
            pass

    due_date_value = None
    if body.get("due_date"):
        due_date_value = _parse_date_yyyy_mm_dd(body.get("due_date"))
    elif body.get("time"):
        # tolerate the current frontend payload if it still sends "time"
        due_date_value = _parse_date_yyyy_mm_dd(body.get("time"))

    print(due_date_value)

    a = Assignment(
        class_id=class_id,
        name=body.get("name"),
        type=body.get("type"),
        due_date=due_date_value,
        score=score_str,
        percent=percent_value,
        time_spent=body.get("time_spent"),
    )

    db.session.add(a)
    db.session.commit()
    return jsonify({"message": "assignment added", "id": a.id}), 201

@grades_bp.route("/assignments/<int:assignment_id>", methods=["DELETE"])
def delete_assignment(assignment_id):
    a = Assignment.query.get_or_404(assignment_id)
    db.session.delete(a)
    db.session.commit()
    return jsonify({"message": "assignment deleted"}), 200

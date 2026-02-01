from flask import Blueprint, request, jsonify
from ..models.models import GradeClass, Assignment
from ..database import db
from datetime import datetime

grades_bp = Blueprint("grades", __name__)

# get all classes
@grades_bp.route("/classes", methods=["GET"])
def get_classes():
    data = [
        {"id": c.id, "name": c.name}
        for c in GradeClass.query.order_by(GradeClass.id).all()
    ]
    return jsonify(data)

# add new class
@grades_bp.route("/classes", methods=["POST"])
def add_class():
    body = request.get_json()
    new_class = GradeClass(name=body.get("name"))
    db.session.add(new_class)
    db.session.commit()
    return jsonify({"message": "class added", "id": new_class.id}), 201

# get assignments for a class
@grades_bp.route("/assignments/<int:class_id>", methods=["GET"])
def get_assignments(class_id):
    assignments = Assignment.query.filter_by(class_id=class_id).order_by(Assignment.time.desc()).all()

    data = [
        {
            "id": a.id,
            "name": a.name,
            "type": a.type,
            "time": a.time.isoformat() if a.time else None,
            "score": a.score,
            "percent": a.percent,
            "time_spent": a.time_spent,

        }
        for a in assignments
    ]
    return jsonify(data)


@grades_bp.route("/assignments/<int:assignment_id>", methods=["PUT"])
def update_assignment(assignment_id):
    a = Assignment.query.get_or_404(assignment_id)
    body = request.get_json() or {}

    # update text fields
    a.name = body.get("name", a.name)
    a.type = body.get("type", a.type)

    # update and recalc percent from score
    if "score" in body:
        a.score = body["score"] or ""
        percent_value = None
        if "/" in a.score:
            try:
                num, denom = a.score.split("/")
                num, denom = float(num), float(denom)
                percent_value = round((num / denom) * 100, 2)
            except Exception:
                pass
        elif a.score.replace(".", "", 1).isdigit():
            percent_value = float(a.score)
        a.percent = percent_value

    # update other fields
    if "time_spent" in body and body["time_spent"] != "":
        try:
            a.time_spent = float(body["time_spent"])
        except ValueError:
            pass

    if "time" in body and body["time"]:
        try:
            a.time = datetime.strptime(body["time"], "%Y-%m-%d").date()
        except Exception:
            pass

    db.session.commit()
    return jsonify({"message": "assignment updated"})

# @grades_bp.route("/assignments/<int:assignment_id>", methods=["PUT"])
# def update_assignment(assignment_id):
#     from datetime import datetime
#     a = Assignment.query.get_or_404(assignment_id)
#     body = request.get_json()

#     if "name" in body:
#         a.name = body["name"]
#     if "type" in body:
#         a.type = body["type"]
#     if "score" in body:
#         a.score = body["score"] or ""
#         if "/" in a.score:
#             try:
#                 num, denom = a.score.split("/")
#                 num, denom = float(num), float(denom)
#                 a.percent = round((num / denom) * 100, 2)
#             except Exception:
#                 a.percent = None
#         elif a.score.replace('.', '', 1).isdigit():
#             a.percent = float(a.score)
#         else:
#             a.percent = None


#     if "percent" in body and body["percent"] != "":
#         try:
#             a.percent = float(body["percent"])
#         except ValueError:
#             pass

#     if "time_spent" in body and body["time_spent"] != "":
#         try:
#             a.time_spent = float(body["time_spent"])
#         except ValueError:
#             pass

#     if "time" in body and body["time"]:
#         try:
#             # handle simple date (YYYY-MM-DD) or full timestamp
#             if len(body["time"]) == 10:
#                 a.time = datetime.strptime(body["time"], "%Y-%m-%d").date()

#             else:
#                 a.time = datetime.fromisoformat(body["time"])
#         except Exception:
#             pass


#     db.session.commit()
#     return jsonify({"message": "assignment updated"})

@grades_bp.route("/assignments/<int:class_id>", methods=["POST"])
def add_assignment(class_id):
    body = request.get_json()
    score_str = body.get("score")
    percent_value = None

    # auto-calc percent if score is like "48/50"
    if score_str and "/" in score_str:
        try:
            num, denom = score_str.split("/")
            num, denom = float(num), float(denom)
            percent_value = round((num / denom) * 100, 2)
        except Exception:
            pass

    time_value = None
    if body.get("time"):
        try:
            time_value = datetime.strptime(body["time"], "%Y-%m-%d").date()
        except Exception:
            pass

    a = Assignment(
        class_id=class_id,
        name=body.get("name"),
        type=body.get("type"),
        time=time_value,
        score=body.get("score"),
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

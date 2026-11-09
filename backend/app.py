from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from datetime import datetime
import subprocess
import sys
import os
import json
from sqlalchemy import inspect

from .config import Config
from .database import db

from .routes.grades import grades_bp
from .routes.sessions import sessions_bp, breaks_bp
from .routes.sudoku import sudoku_bp
from .routes.purchases import purchases_bp
from .routes.todos import todos_bp

from .models.models import GradeClass, Assignment, BreakIdea, TodoList


BREAK_IDEAS = [
    "🚶‍♀️ Take a short walk outside",
    "🎧 Listen to your favorite song",
    "📝 Write in your journal",
    "🌤️ Look out the window for a few minutes",
    "💪 Do 10 pushups or jumping jacks",
    "🧘‍♀️ Meditate or take deep breaths",
    "💧 Drink a glass of water",
    "🤸‍♂️ Stretch for a few minutes",
    "✍️ Write a short story",
    "🎨 Doodle",
    "🐶 Look at cute animal pictures",
    "📸 Look through old photos",
    "🖍️ Color with markers",
    "🪶 Write a short poem",
    "🍎 Eat a healthy snack",
    "☕ Make a warm drink and enjoy it slowly",
    "🎮 Play a short game or puzzle",
    "🌿 Step outside and take a few deep breaths of fresh air",
    "🕯️ Light a candle and relax for a minute",
    "🧩 Do a quick brain teaser or sudoku",
    "💭 Daydream",
    "🧦 Put on cozy clothes or fuzzy socks",
]


app = Flask(__name__)
app.config.from_object(Config)
CORS(app, resources={r"/api/*": {"origins": "*"}})

print("cwd:", os.getcwd())
print("db:", app.config["SQLALCHEMY_DATABASE_URI"])


db.init_app(app)

app.register_blueprint(sessions_bp, url_prefix="/api/sessions")
app.register_blueprint(grades_bp, url_prefix="/api/grades")
app.register_blueprint(breaks_bp, url_prefix="/api/breaks")
app.register_blueprint(sudoku_bp, url_prefix="/api/sudoku")
app.register_blueprint(purchases_bp, url_prefix="/api/purchases")
app.register_blueprint(todos_bp, url_prefix="/api/todos")

SNAPSHOT_DIR = os.path.join(os.path.dirname(__file__), "static", "screenshots")
PUZZLE_DIR = os.path.join(os.path.dirname(__file__), "static", "puzzle_images")

with app.app_context():
    db.create_all()

    def ensure_assignment_column(name, sql):
        inspector = inspect(db.engine)
        columns = {column["name"] for column in inspector.get_columns("assignment")}
        if name in columns:
            return
        with db.engine.connect() as _conn:
            _conn.execute(db.text(sql))
            _conn.commit()

    ensure_assignment_column("due_time", "ALTER TABLE assignment ADD COLUMN due_time VARCHAR(5)")
    ensure_assignment_column("subtasks", "ALTER TABLE assignment ADD COLUMN subtasks TEXT")
    ensure_assignment_column("starred", "ALTER TABLE assignment ADD COLUMN starred BOOLEAN NOT NULL DEFAULT FALSE")
    if not BreakIdea.query.first():
        for text in BREAK_IDEAS:
            db.session.add(BreakIdea(text=text))
        db.session.commit()


@app.route("/")
def home():
    return {"message": "api running"}


@app.route("/api/classes", methods=["GET", "POST"])
def handle_classes():
    if request.method == "GET":
        classes = GradeClass.query.order_by(GradeClass.created_at.asc()).all()
        return jsonify([{"id": c.id, "name": c.name} for c in classes])

    data = request.get_json() or {}
    new_class = GradeClass(name=data.get("name"))
    db.session.add(new_class)
    db.session.commit()
    return jsonify({"id": new_class.id, "name": new_class.name}), 201


def _parse_date(s):
    if not s:
        return None
    try:
        return datetime.fromisoformat(str(s).strip())
    except Exception:
        return None

def _assignment_dict(a: Assignment):
    return {
        "id": a.id,
        "title": a.title,
        "course": a.course,
        "status": a.status,
        "length": a.length,
        "due_date": a.due_date.isoformat() if a.due_date else "",
        "due_time": a.due_time or "",
        "notes": a.notes or "",
        "starred": bool(a.starred),
        "subtasks": json.loads(a.subtasks) if a.subtasks else [],
        "created_at": a.created_at.isoformat() if a.created_at else None,
        "updated_at": a.updated_at.isoformat() if a.updated_at else None,
    }

@app.route("/api/assignments", methods=["GET"])
def list_assignments():
    rows = (
        Assignment.query
        .order_by(
            Assignment.due_date.is_(None).asc(),
            Assignment.due_date.asc(),
            Assignment.created_at.asc(),
        )
        .all()
    )
    return jsonify([_assignment_dict(r) for r in rows])

@app.route("/api/assignments", methods=["POST"])
def create_assignment():
    body = request.get_json() or {}

    print('p',body.get("due_date"), _parse_date(body.get("due_date")))

    title = (body.get("title") or "").strip()
    course = (body.get("course") or "").strip()
    status = (body.get("status") or "").strip()
    length = (body.get("length") or "").strip()
    due_date = _parse_date(body.get("due_date"))
    due_time = (body.get("due_time") or "").strip() or None
    notes = (body.get("notes") or "").strip()
    starred = bool(body.get("starred", False))

    if not title or not course or not status or not length:
        return jsonify({"error": "missing required fields: title, course, status, length"}), 400

    print('due date', due_date)

    a = Assignment(
        title=title,
        course=course,
        status=status,
        length=length,
        due_date=due_date,
        due_time=due_time,
        notes=notes,
        starred=starred,
    )
    db.session.add(a)
    db.session.commit()
    return jsonify(_assignment_dict(a)), 201

@app.route("/api/assignments/<int:assignment_id>", methods=["PUT"])
def update_assignment(assignment_id):
    a = Assignment.query.get_or_404(assignment_id)
    body = request.get_json() or {}

    if "title" in body:
        a.title = (body.get("title") or "").strip() or a.title
    if "course" in body:
        a.course = (body.get("course") or "").strip() or a.course
    if "status" in body:
        a.status = (body.get("status") or "").strip() or a.status
    if "length" in body:
        a.length = (body.get("length") or "").strip() or a.length
    if "due_date" in body:
        a.due_date = _parse_date(body.get("due_date"))
    if "due_time" in body:
        a.due_time = (body.get("due_time") or "").strip() or None
    if "notes" in body:
        a.notes = (body.get("notes") or "").strip()
    if "starred" in body:
        a.starred = bool(body.get("starred"))
    if a.status == "done":
        a.starred = False
    if "subtasks" in body:
        a.subtasks = json.dumps(body["subtasks"]) if body["subtasks"] is not None else None

    db.session.commit()
    return jsonify(_assignment_dict(a))

@app.route("/api/assignments/<int:assignment_id>", methods=["DELETE"])
def delete_assignment(assignment_id):
    a = Assignment.query.get_or_404(assignment_id)
    db.session.delete(a)
    db.session.commit()
    return jsonify({"message": "deleted"}), 200

@app.route("/api/assignments/clear", methods=["POST"])
def clear_assignments():
    db.session.query(Assignment).delete()
    db.session.commit()
    return jsonify({"message": "cleared"}), 200


# @app.route("/api/assignments/<int:class_id>", methods=["GET", "POST"])
# def handle_assignments(class_id):
#     if request.method == "GET":
#         assignments = (
#             Assignment.query.filter_by(class_id=class_id)
#             .order_by(Assignment.time.asc())
#             .all()
#         )
#         return jsonify(
#             [
#                 {
#                     "id": a.id,
#                     "name": a.name,
#                     "type": a.type,
#                     "time": a.time.isoformat() if a.time else None,
#                     "score": a.score,
#                     "percent": a.percent,
#                     "time_spent": a.time_spent,
#                 }
#                 for a in assignments
#             ]
#         )

#     data = request.get_json() or {}
#     score_str = data.get("score")
#     percent_value = None

#     try:
#         num, denom = score_str.split("/")
#         num, denom = float(num), float(denom)
#         percent_value = round((num / denom) * 100, 2)
#     except Exception:
#         pass

#     if data.get("time"):
#         try:
#             time_value = datetime.strptime(data["time"], "%Y-%m-%d").date()
#         except Exception:
#             time_value = None
#     else:
#         time_value = None

#     new_assignment = Assignment(
#         class_id=class_id,
#         name=data.get("name"),
#         type=data.get("type"),
#         time=time_value,
#         score=score_str,
#         percent=percent_value,
#         time_spent=data.get("time_spent"),
#     )
#     db.session.add(new_assignment)
#     db.session.commit()
#     return jsonify({"id": new_assignment.id}), 201


@app.route("/api/start_rainforest", methods=["POST"])
def start_rainforest():
    script_path = os.path.join(os.path.dirname(__file__), "rainforest", "rainforest_main.py")
    subprocess.Popen([sys.executable, script_path])
    return {"message": "rainforest started"}, 201


@app.route("/api/snapshots", methods=["GET"])
def get_snapshots():
    os.makedirs(SNAPSHOT_DIR, exist_ok=True)
    files = sorted(
        [{"filename": f} for f in os.listdir(SNAPSHOT_DIR) if f.lower().endswith((".png", ".jpg", ".jpeg"))],
        key=lambda x: os.path.getmtime(os.path.join(SNAPSHOT_DIR, x["filename"])),
        reverse=True,
    )
    return jsonify(files)


@app.route("/api/snapshots/<path:filename>")
def serve_snapshot(filename):
    return send_from_directory(SNAPSHOT_DIR, filename)


@app.route("/api/puzzle_images")
def list_puzzle_images():
    return jsonify(
        [
            f
            for f in os.listdir(PUZZLE_DIR)
            if f.lower().endswith((".jpg", ".png", ".jpeg"))
        ]
    )


@app.route("/api/puzzle_images/<path:filename>")
def serve_puzzle_image(filename):
    response = send_from_directory(PUZZLE_DIR, filename)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response


if __name__ == "__main__":
    app.run(debug=True, port=5500)

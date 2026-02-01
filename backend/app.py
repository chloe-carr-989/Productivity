from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from .config import Config
from .database import db
# from .routes.stats import stats_bp
from .routes.grades import grades_bp
from .routes.sessions import sessions_bp, breaks_bp
from .models.models import GradeClass, Assignment, BreakIdea
from .routes.sudoku import sudoku_bp
from datetime import datetime, date
import subprocess, sys, os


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
];



app = Flask(__name__)
app.config.from_object(Config)
CORS(app, resources={r"/api/*": {"origins": "*"}})

db.init_app(app)

# app.register_blueprint(classes_bp, url_prefix="/api/stats")
app.register_blueprint(sessions_bp, url_prefix="/api/sessions")
app.register_blueprint(grades_bp, url_prefix="/api/grades")
app.register_blueprint(breaks_bp, url_prefix="/api/breaks")
app.register_blueprint(sudoku_bp, url_prefix="/api/sudoku")

# folder where screenshots are stored
SNAPSHOT_DIR = os.path.join(os.path.dirname(__file__), "static", "screenshots")
PUZZLE_DIR = os.path.join(os.path.dirname(__file__), "static", "puzzle_images")

with app.app_context():
    db.create_all()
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

    if request.method == "POST":
        data = request.get_json() or {}
        new_class = GradeClass(name=data.get("name"))
        db.session.add(new_class)
        db.session.commit()
        return jsonify({"id": new_class.id, "name": new_class.name}), 201


@app.route("/api/assignments/<int:class_id>", methods=["GET", "POST"])
def handle_assignments(class_id):
    if request.method == "GET":
        assignments = Assignment.query.filter_by(class_id=class_id).order_by(Assignment.time.asc()).all()
        return jsonify([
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
        ])

    if request.method == "POST":
        data = request.get_json() or {}
        score_str = data.get("score")
        percent_value = None
        try:
            num, denom = score_str.split("/")
            num, denom = float(num), float(denom)
            percent_value = round((num / denom) * 100, 2)
        except Exception:
            pass


        if data.get("time"):
            try:
                time_value = datetime.strptime(data["time"], "%Y-%m-%d").date()
            except Exception:
                time_value = None
        else:
            time_value = None

        new_assignment = Assignment(
            class_id=class_id,
            name=data.get("name"),
            type=data.get("type"),
            time=time_value,
            score=score_str,
            percent=percent_value,
            time_spent=data.get("time_spent")
        )
        db.session.add(new_assignment)
        db.session.commit()
        return jsonify({"id": new_assignment.id}), 201


@app.route("/api/start_rainforest", methods=["POST"])
def start_rainforest():
    # find the rainforest_main.py path
    script_path = os.path.join(os.path.dirname(__file__), "rainforest", "rainforest_main.py")

    # run in background so Flask stays responsive
    subprocess.Popen([sys.executable, script_path])

    return {"message": "rainforest started"}, 201

# --- placeholder gallery route ---
@app.route("/api/snapshots", methods=["GET"])
def get_snapshots():
    """
    returns a list of snapshot filenames (png/jpg) in the static/screenshots directory.
    """
    os.makedirs(SNAPSHOT_DIR, exist_ok=True)
    files = sorted(
        [{"filename": f} for f in os.listdir(SNAPSHOT_DIR) if f.lower().endswith((".png", ".jpg", ".jpeg"))],
        key=lambda x: os.path.getmtime(os.path.join(SNAPSHOT_DIR, x["filename"])),
        reverse=True
    )

    return jsonify(files)

@app.route("/api/snapshots/<path:filename>")
def serve_snapshot(filename):
    """
    serves an individual snapshot image from the static/screenshots directory.
    """
    return send_from_directory(SNAPSHOT_DIR, filename)


@app.route("/api/puzzle_images")
def list_puzzle_images():
    import os, json
    # still read backend/static/puzzle_images but don't serve directly
    PUZZLE_DIR = os.path.join(os.path.dirname(__file__), "static", "puzzle_images")
    return jsonify([f for f in os.listdir(PUZZLE_DIR)
                    if f.lower().endswith((".jpg", ".png", ".jpeg"))])

@app.route("/api/puzzle_images/<path:filename>")
def serve_puzzle_image(filename):
    response = send_from_directory(PUZZLE_DIR, filename)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response


if __name__ == "__main__":
    app.run(debug=True, port=5500)

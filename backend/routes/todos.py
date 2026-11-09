from flask import Blueprint, request, jsonify
from datetime import date as date_type, datetime
import json

from ..database import db
from ..models.models import TodoList

todos_bp = Blueprint("todos", __name__)


def _parse_date(s):
    if not s:
        return None
    try:
        return date_type.fromisoformat(str(s).strip())
    except Exception:
        return None


def _as_dict(t):
    return {
        "id": t.id,
        "date": t.date.isoformat() if t.date else None,
        "end_date": t.end_date.isoformat() if t.end_date else None,
        "title": t.title or "",
        "sections": json.loads(t.sections) if t.sections else [],
        "created_at": t.created_at.isoformat() if t.created_at else None,
    }


@todos_bp.route("/", methods=["GET"])
def list_todos():
    rows = TodoList.query.order_by(TodoList.date.desc(), TodoList.id.desc()).all()
    return jsonify([_as_dict(r) for r in rows])


@todos_bp.route("/", methods=["POST"])
def create_todo():
    body = request.get_json() or {}
    d = _parse_date(body.get("date"))
    if not d:
        return jsonify({"error": "date required"}), 400
    t = TodoList(
        date=d,
        end_date=_parse_date(body.get("end_date")),
        title=(body.get("title") or "").strip() or None,
        sections=json.dumps(body.get("sections") or []),
    )
    db.session.add(t)
    db.session.commit()
    return jsonify(_as_dict(t)), 201


@todos_bp.route("/<int:todo_id>", methods=["PUT"])
def update_todo(todo_id):
    t = TodoList.query.get_or_404(todo_id)
    body = request.get_json() or {}
    if "date" in body:
        d = _parse_date(body["date"])
        if d:
            t.date = d
    if "end_date" in body:
        t.end_date = _parse_date(body["end_date"])
    if "title" in body:
        t.title = (body["title"] or "").strip() or None
    if "sections" in body:
        t.sections = json.dumps(body["sections"])
    db.session.commit()
    return jsonify(_as_dict(t))


@todos_bp.route("/<int:todo_id>", methods=["DELETE"])
def delete_todo(todo_id):
    t = TodoList.query.get_or_404(todo_id)
    db.session.delete(t)
    db.session.commit()
    return jsonify({"ok": True})

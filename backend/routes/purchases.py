# backend/routes/purchases.py
from flask import Blueprint, request, jsonify
from datetime import date as date_type

from ..database import db
from ..models.models import DiningDollarsPurchase

purchases_bp = Blueprint("purchases", __name__)


def _as_dict(p):
    return {
        "id": p.id,
        "amount": p.amount,
        "date": p.date.isoformat() if p.date else None,
        "place": p.place,
        "items": p.items,
        "notes": p.notes or "",
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


def _parse_date(s):
    if not s:
        return None
    return date_type.fromisoformat(str(s).strip())


@purchases_bp.route("/", methods=["GET"])
def list_purchases():
    purchases = (
        DiningDollarsPurchase.query
        .order_by(DiningDollarsPurchase.date.asc(), DiningDollarsPurchase.id.asc())
        .all()
    )
    return jsonify([_as_dict(p) for p in purchases])


@purchases_bp.route("/", methods=["POST"])
def add_purchase():
    body = request.get_json() or {}

    if not isinstance(body, dict):
        return jsonify({"error": "expected a JSON object"}), 400

    amt = body.get("amount")
    dt = _parse_date(body.get("date"))
    place = (body.get("place") or "").strip()
    items = (body.get("items") or "").strip()
    notes = (body.get("notes") or "").strip()

    if amt is None or dt is None or not place or not items:
        return jsonify({"error": "missing required fields: amount, date, place, items"}), 400

    try:
        amt = float(amt)
    except Exception:
        return jsonify({"error": "amount must be a number"}), 400

    p = DiningDollarsPurchase(
        amount=amt,
        date=dt,
        place=place,
        items=items,
        notes=notes,
    )
    db.session.add(p)
    db.session.commit()
    return jsonify({"message": "purchase added", "id": p.id}), 201


@purchases_bp.route("/bulk", methods=["POST"])
def add_purchases_bulk():
    body = request.get_json()

    if body is None:
        return jsonify({"error": "missing json body"}), 400

    if isinstance(body, list):
        rows = body
    elif isinstance(body, dict):
        rows = body.get("rows")
    else:
        return jsonify({"error": "invalid json body"}), 400

    if not isinstance(rows, list):
        return jsonify({"error": "expected JSON body as { rows: [...] } or a raw array"}), 400

    created_ids = []
    errors = []

    for i, r in enumerate(rows):
        if not isinstance(r, dict):
            errors.append({"row": i + 1, "error": "row must be an object"})
            continue

        amt = r.get("amount")
        dt = _parse_date(r.get("date"))
        place = (r.get("place") or "").strip()
        items = (r.get("items") or "").strip()
        notes = (r.get("notes") or "").strip()

        if amt is None or dt is None or not place or not items:
            errors.append({"row": i + 1, "error": "missing required fields: amount, date, place, items"})
            continue

        try:
            amt = float(amt)
        except Exception:
            errors.append({"row": i + 1, "error": "amount must be a number"})
            continue

        p = DiningDollarsPurchase(
            amount=amt,
            date=dt,
            place=place,
            items=items,
            notes=notes,
        )
        db.session.add(p)
        db.session.flush()
        created_ids.append(p.id)

    if errors:
        db.session.rollback()
        return jsonify({"error": "bulk insert failed", "details": errors}), 400

    db.session.commit()
    return jsonify({"message": "bulk purchases added", "ids": created_ids}), 201

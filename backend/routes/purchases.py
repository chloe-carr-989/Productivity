# backend/routes/purchases.py
from flask import Blueprint, request, jsonify
from datetime import date as date_type
import re

from ..database import db
from ..models.models import DiningDollarsPurchase, GroceryPurchase

purchases_bp = Blueprint("purchases", __name__)


def _parse_date(s):
    if not s:
        return None
    return date_type.fromisoformat(str(s).strip())

_M_TAG_RE = re.compile(r"\(\s*m\s*\)", re.IGNORECASE)

def _normalize_place_and_person(place_raw):
    place = (place_raw or "").strip()
    if _M_TAG_RE.search(place):
        cleaned = _M_TAG_RE.sub(" ", place)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned, "m"
    return place, "c"


# ---------- dining dollars ----------

def _as_dining_dict(p):
    return {
        "id": p.id,
        "amount": p.amount,
        "date": p.date.isoformat() if p.date else None,
        "place": p.place,
        "items": p.items,
        "notes": p.notes or "",
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


@purchases_bp.route("/", methods=["GET"])
def list_purchases():
    purchases = (
        DiningDollarsPurchase.query
        .order_by(DiningDollarsPurchase.date.asc(), DiningDollarsPurchase.id.asc())
        .all()
    )
    return jsonify([_as_dining_dict(p) for p in purchases])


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


# ---------- groceries ----------

def _as_grocery_dict(g):
    return {
        "id": g.id,
        "food": g.food,
        "food_type": g.food_type,
        "price": g.price,
        "place": g.place,
        "person": g.person,
        "date": g.date.isoformat() if g.date else None,
        "notes": g.notes or "",
        "created_at": g.created_at.isoformat() if g.created_at else None,
    }


@purchases_bp.route("/groceries", methods=["GET"])
def list_groceries():
    rows = (
        GroceryPurchase.query
        .order_by(GroceryPurchase.date.asc(), GroceryPurchase.id.asc())
        .all()
    )
    return jsonify([_as_grocery_dict(r) for r in rows])


@purchases_bp.route("/groceries", methods=["POST"])
def add_grocery():
    body = request.get_json() or {}

    if not isinstance(body, dict):
        return jsonify({"error": "expected a JSON object"}), 400

    food = (body.get("food") or "").strip()
    food_type = (body.get("food_type") or "").strip()
    place, person = _normalize_place_and_person(body.get("place"))
    notes = (body.get("notes") or "").strip()

    price = body.get("price")
    dt = _parse_date(body.get("date")) or date_type.today()

    if not food or not food_type or not place or price is None:
        return jsonify({"error": "missing required fields: food, food_type, price, place"}), 400

    try:
        price = float(price)
    except Exception:
        return jsonify({"error": "price must be a number"}), 400

    g = GroceryPurchase(
        food=food,
        food_type=food_type,
        price=price,
        place=place,
        person=person,
        date=dt,
        notes=notes,
    )
    db.session.add(g)
    db.session.commit()
    return jsonify({"message": "grocery added", "id": g.id}), 201


@purchases_bp.route("/groceries/bulk", methods=["POST"])
def add_groceries_bulk():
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

        food = (r.get("food") or "").strip()
        food_type = (r.get("food_type") or "").strip()
        place, person = _normalize_place_and_person(r.get("place"))
        notes = (r.get("notes") or "").strip()

        price = r.get("price")
        dt = _parse_date(r.get("date")) or date_type.today()

        if not food or not food_type or not place or price is None:
            errors.append({"row": i + 1, "error": "missing required fields: food, food_type, price, place"})
            continue

        try:
            price = float(price)
        except Exception:
            errors.append({"row": i + 1, "error": "price must be a number"})
            continue

        g = GroceryPurchase(
            food=food,
            food_type=food_type,
            price=price,
            place=place,
            person=person,
            date=dt,
            notes=notes,
        )
        db.session.add(g)
        db.session.flush()
        created_ids.append(g.id)

    if errors:
        db.session.rollback()
        return jsonify({"error": "bulk insert failed", "details": errors}), 400

    db.session.commit()
    return jsonify({"message": "bulk groceries added", "ids": created_ids}), 201

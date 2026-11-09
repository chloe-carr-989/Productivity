from datetime import datetime
from ..database import db

class GradeClass(db.Model):
    __tablename__ = "grade_class"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # assignments = db.relationship("Assignment", backref="grade_class", cascade="all, delete")
    sessions = db.relationship("Session", backref="grade_class", cascade="all, delete")

class Assignment(db.Model):
    __tablename__ = "assignment"

    id = db.Column(db.Integer, primary_key=True)

    title = db.Column(db.String(200), nullable=False)
    course = db.Column(db.String(80), nullable=False)     # e.g. "CSCI 241"
    status = db.Column(db.String(40), nullable=False)     # e.g. "upcoming", "done"
    length = db.Column(db.String(20), nullable=False)     # short/medium/long

    due_date = db.Column(db.Date, nullable=True)
    due_time = db.Column(db.String(5), nullable=True)   # "HH:MM", optional
    notes = db.Column(db.Text, nullable=True)
    starred = db.Column(db.Boolean, nullable=False, default=False)
    subtasks = db.Column(db.Text, nullable=True)  # JSON: [{id, text, done}]

    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

        
class Session(db.Model):
    __tablename__ = "session"

    id = db.Column(db.Integer, primary_key=True)
    class_id = db.Column(db.Integer, db.ForeignKey("grade_class.id"), nullable=False)
    start_time = db.Column(db.DateTime, default=datetime.utcnow)
    end_time = db.Column(db.DateTime)

class BreakIdea(db.Model):
    __tablename__ = "break_idea"

    id = db.Column(db.Integer, primary_key=True)
    text = db.Column(db.String(200), nullable=False)

class TodoList(db.Model):
    __tablename__ = "todo_list"

    id = db.Column(db.Integer, primary_key=True)
    date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=True)
    title = db.Column(db.String(200), nullable=True)
    sections = db.Column(db.Text, nullable=True)  # JSON: [{id, name, bullets: [{id, text, done, indent}]}]
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)


class TimeLog(db.Model):
    __tablename__ = "time_log"
    id = db.Column(db.Integer, primary_key=True)
    class_name = db.Column(db.String(100))
    assignment_name = db.Column(db.String(100))
    minutes_spent = db.Column(db.Float)
    productive_rating = db.Column(db.Integer)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)



# ---- spending ----

class DiningDollarsPurchase(db.Model):
    __tablename__ = "dining_dollars_purchase"

    id = db.Column(db.Integer, primary_key=True)
    amount = db.Column(db.Float, nullable=False)
    date = db.Column(db.Date, nullable=False)  # "2026-01-22"
    place = db.Column(db.String(120), nullable=False)
    items = db.Column(db.String(255), nullable=False)
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

# ---- groceries ----

class GroceryPurchase(db.Model):
    __tablename__ = "grocery_purchase"

    id = db.Column(db.Integer, primary_key=True)
    food = db.Column(db.String(160), nullable=False)
    food_type = db.Column(db.String(120), nullable=False)  # e.g. vegetables, protein, breakfast
    price = db.Column(db.Float, nullable=False)
    place = db.Column(db.String(120), nullable=False)
    person = db.Column(db.String(1), nullable=False, default="c")  # "m" or "c"
    date = db.Column(db.Date, nullable=False)  # allow setting; backend will default to today if omitted
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

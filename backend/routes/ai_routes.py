from flask import Blueprint, request, jsonify
from backend.database import users_col, workouts_col, diet_col, progress_col, chat_col
from backend.ai_engine import (
    query_ollama,
    build_workout_prompt,
    build_diet_prompt,
    build_chat_prompt,
    build_progress_prompt,
    build_recommendations_prompt,
    build_safety_prompt,
)
from bson import ObjectId
from datetime import datetime

ai_bp = Blueprint("ai", __name__)

INJURY_KEYWORDS = [
    "pain", "injury", "injured", "hurt", "ache", "sprain", "strain",
    "fracture", "broken", "surgery", "medical", "doctor", "hospital",
    "swelling", "bleed", "cramp", "dizzy", "chest pain", "breathless"
]


def get_user(user_id):
    try:
        user = users_col.find_one({"_id": ObjectId(user_id)})
        if user:
            user["_id"] = str(user["_id"])
        return user
    except Exception:
        return None


def serialize(doc):
    doc["_id"] = str(doc["_id"])
    return doc


# ─── 1. WORKOUT PLAN ───────────────────────────────────────────────────────────
@ai_bp.route("/workout/<user_id>", methods=["POST"])
def generate_workout(user_id):
    user = get_user(user_id)
    if not user:
        return jsonify({"error": "User not found"}), 404

    prompt = build_workout_prompt(user)
    result = query_ollama(prompt)

    doc = {
        "user_id": user_id,
        "plan": result,
        "created_at": datetime.utcnow().isoformat()
    }
    ins = workouts_col.insert_one(doc)
    doc["_id"] = str(ins.inserted_id)
    return jsonify({"workout_plan": result, "id": doc["_id"]}), 200


@ai_bp.route("/workout/history/<user_id>", methods=["GET"])
def workout_history(user_id):
    plans = list(workouts_col.find({"user_id": user_id}).sort("created_at", -1).limit(10))
    return jsonify([serialize(p) for p in plans]), 200


# ─── 2. DIET PLAN ─────────────────────────────────────────────────────────────
@ai_bp.route("/diet/<user_id>", methods=["POST"])
def generate_diet(user_id):
    user = get_user(user_id)
    if not user:
        return jsonify({"error": "User not found"}), 404

    prompt = build_diet_prompt(user)
    result = query_ollama(prompt)

    doc = {
        "user_id": user_id,
        "plan": result,
        "created_at": datetime.utcnow().isoformat()
    }
    ins = diet_col.insert_one(doc)
    doc["_id"] = str(ins.inserted_id)
    return jsonify({"diet_plan": result, "id": doc["_id"]}), 200


@ai_bp.route("/diet/history/<user_id>", methods=["GET"])
def diet_history(user_id):
    plans = list(diet_col.find({"user_id": user_id}).sort("created_at", -1).limit(10))
    return jsonify([serialize(p) for p in plans]), 200


# ─── 3. AI CHAT ───────────────────────────────────────────────────────────────
@ai_bp.route("/chat/<user_id>", methods=["POST"])
def ai_chat(user_id):
    user = get_user(user_id)
    if not user:
        return jsonify({"error": "User not found"}), 404

    data = request.json
    question = data.get("question", "")
    if not question:
        return jsonify({"error": "Question is required"}), 400

    # Safety filter
    question_lower = question.lower()
    if any(kw in question_lower for kw in INJURY_KEYWORDS):
        prompt = build_safety_prompt(question)
        is_safety = True
    else:
        prompt = build_chat_prompt(user, question)
        is_safety = False

    answer = query_ollama(prompt)

    doc = {
        "user_id": user_id,
        "question": question,
        "answer": answer,
        "is_safety_response": is_safety,
        "created_at": datetime.utcnow().isoformat()
    }
    ins = chat_col.insert_one(doc)
    doc["_id"] = str(ins.inserted_id)
    return jsonify({"answer": answer, "is_safety": is_safety}), 200


@ai_bp.route("/chat/history/<user_id>", methods=["GET"])
def chat_history(user_id):
    chats = list(chat_col.find({"user_id": user_id}).sort("created_at", -1).limit(50))
    return jsonify([serialize(c) for c in chats]), 200


# ─── 4. PROGRESS ANALYSIS ─────────────────────────────────────────────────────
@ai_bp.route("/progress/<user_id>", methods=["POST"])
def log_progress(user_id):
    user = get_user(user_id)
    if not user:
        return jsonify({"error": "User not found"}), 404

    data = request.json  # { weight, workouts_done, feeling, notes }
    data["user_id"] = user_id
    data["logged_at"] = datetime.utcnow().isoformat()

    ins = progress_col.insert_one(data)
    data["_id"] = str(ins.inserted_id)
    return jsonify({"message": "Progress logged", "entry": data}), 201


@ai_bp.route("/progress/analyze/<user_id>", methods=["POST"])
def analyze_progress(user_id):
    user = get_user(user_id)
    if not user:
        return jsonify({"error": "User not found"}), 404

    # Get last 7 progress entries
    entries = list(progress_col.find({"user_id": user_id}).sort("logged_at", -1).limit(7))
    entries = [serialize(e) for e in entries]

    if not entries:
        return jsonify({"error": "No progress data found. Log your progress first."}), 400

    progress_data = {"entries": entries, "count": len(entries)}
    prompt = build_progress_prompt(user, progress_data)
    result = query_ollama(prompt)

    return jsonify({"analysis": result, "entries_analyzed": len(entries)}), 200


@ai_bp.route("/progress/history/<user_id>", methods=["GET"])
def progress_history(user_id):
    entries = list(progress_col.find({"user_id": user_id}).sort("logged_at", -1).limit(30))
    return jsonify([serialize(e) for e in entries]), 200


# ─── 5. SMART RECOMMENDATIONS ─────────────────────────────────────────────────
@ai_bp.route("/recommendations/<user_id>", methods=["GET"])
def smart_recommendations(user_id):
    user = get_user(user_id)
    if not user:
        return jsonify({"error": "User not found"}), 404

    entries = list(progress_col.find({"user_id": user_id}).sort("logged_at", -1).limit(7))
    entries = [serialize(e) for e in entries]
    progress_data = {"entries": entries, "count": len(entries)}

    prompt = build_recommendations_prompt(user, progress_data)
    result = query_ollama(prompt)
    return jsonify({"recommendations": result}), 200


# ─── 6. SAFETY CHECK ──────────────────────────────────────────────────────────
@ai_bp.route("/safety", methods=["POST"])
def safety_check():
    data = request.json
    message = data.get("message", "")
    if not message:
        return jsonify({"error": "Message required"}), 400

    prompt = build_safety_prompt(message)
    result = query_ollama(prompt)
    return jsonify({"response": result}), 200


# ─── DASHBOARD STATS ──────────────────────────────────────────────────────────
@ai_bp.route("/stats/<user_id>", methods=["GET"])
def get_stats(user_id):
    workout_count = workouts_col.count_documents({"user_id": user_id})
    diet_count = diet_col.count_documents({"user_id": user_id})
    chat_count = chat_col.count_documents({"user_id": user_id})
    progress_count = progress_col.count_documents({"user_id": user_id})

    # Latest weight from progress
    latest = progress_col.find_one({"user_id": user_id}, sort=[("logged_at", -1)])
    current_weight = latest.get("weight") if latest else None

    return jsonify({
        "workouts_generated": workout_count,
        "diet_plans_generated": diet_count,
        "chat_messages": chat_count,
        "progress_entries": progress_count,
        "current_weight": current_weight
    }), 200

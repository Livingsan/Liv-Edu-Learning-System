from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from bson import ObjectId
from app.models.chat import ChatMessage
from app.core.security import get_current_user
from app.core.database import get_db
from app.services.ai_service import ai_service

router = APIRouter(prefix="/ai", tags=["AI Chat"])

SYSTEM_PROMPT = """You are an expert AI academic tutor for students. You help with:
- Mathematics (algebra, calculus, statistics, geometry)
- Programming (Python, Java, C++, JavaScript, SQL, algorithms)
- Science (physics, chemistry, biology)
- Database concepts (SQL, NoSQL, ER diagrams)
- General academic subjects

Always explain concepts clearly, provide examples, and structure your responses well.
Use markdown formatting for code blocks and mathematical expressions."""

@router.post("/chat")
async def chat(message: ChatMessage, current_user=Depends(get_current_user), db=Depends(get_db)):
    # Load last 10 messages for context
    history = await db.chat_history.find(
        {"user_id": current_user["id"]}
    ).sort("timestamp", -1).limit(10).to_list(10)
    history.reverse()

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    for h in history:
        messages.append({"role": h["role"], "content": h["content"]})
    messages.append({"role": "user", "content": message.content})

    response = await ai_service.chat(messages)

    # Save to history
    now = datetime.utcnow()
    await db.chat_history.insert_many([
        {"user_id": current_user["id"], "role": "user", "content": message.content, "subject": message.subject, "timestamp": now},
        {"user_id": current_user["id"], "role": "assistant", "content": response, "subject": message.subject, "timestamp": now}
    ])

    return {"response": response, "timestamp": now.isoformat()}

@router.get("/chat/history")
async def get_chat_history(limit: int = 50, current_user=Depends(get_current_user), db=Depends(get_db)):
    history = await db.chat_history.find({"user_id": current_user["id"]}).sort("timestamp", -1).limit(limit).to_list(limit)
    for h in history:
        h["id"] = str(h["_id"])
        h.pop("_id", None)
    history.reverse()
    return history

@router.delete("/chat/history")
async def clear_chat_history(current_user=Depends(get_current_user), db=Depends(get_db)):
    await db.chat_history.delete_many({"user_id": current_user["id"]})
    return {"message": "Chat history cleared"}

@router.post("/timetable")
async def generate_timetable(params: dict, current_user=Depends(get_current_user), db=Depends(get_db)):
    timetable = await ai_service.generate_timetable(params)
    await db.timetables.insert_one({
        "user_id": current_user["id"],
        "timetable": timetable,
        "params": params,
        "created_at": datetime.utcnow()
    })
    return timetable

@router.get("/timetable/latest")
async def get_latest_timetable(current_user=Depends(get_current_user), db=Depends(get_db)):
    tt = await db.timetables.find_one({"user_id": current_user["id"]}, sort=[("created_at", -1)])
    if not tt:
        return {}
    tt["id"] = str(tt["_id"])
    tt.pop("_id", None)
    return tt

@router.get("/recommendations")
async def get_recommendations(current_user=Depends(get_current_user), db=Depends(get_db)):
    # Gather user data
    sessions = await db.study_sessions.find({"user_id": current_user["id"]}).to_list(20)
    quiz_results = await db.quiz_results.find({"user_id": current_user["id"]}).sort("created_at", -1).limit(10).to_list(10)
    enrollments = await db.enrollments.find({"student_id": current_user["id"]}).to_list(20)

    subjects = list({s.get("subject", "") for s in sessions if s.get("subject")})
    quiz_scores = [{"subject": q.get("topic", ""), "score": q.get("score", 0)} for q in quiz_results]
    weak_topics = [q["subject"] for q in quiz_scores if q["score"] < 60]

    user = await db.users.find_one({"_id": ObjectId(current_user["id"])})
    total_hours = user.get("total_study_hours", 0)

    user_data = {
        "subjects": subjects,
        "weak_topics": list(set(weak_topics)),
        "quiz_scores": quiz_scores,
        "study_hours": total_hours,
        "completed_courses": [e["course_id"] for e in enrollments]
    }

    recommendations = await ai_service.get_recommendations(user_data)

    # Save recommendations
    await db.recommendations.delete_many({"user_id": current_user["id"]})
    if recommendations:
        for r in recommendations:
            r["user_id"] = current_user["id"]
            r["created_at"] = datetime.utcnow()
        await db.recommendations.insert_many(recommendations)

    return recommendations

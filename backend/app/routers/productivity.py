from fastapi import APIRouter, HTTPException, Depends
from typing import List
from datetime import datetime
from bson import ObjectId
from app.models.task import TaskCreate, TaskUpdate, StudySessionCreate, StudySessionEnd, GoalCreate
from app.core.security import get_current_user
from app.core.database import get_db

router = APIRouter(prefix="/productivity", tags=["Productivity"])

def serialize(doc):
    if doc:
        doc["id"] = str(doc["_id"])
        doc.pop("_id", None)
    return doc

def serialize_list(docs):
    return [serialize(doc) for doc in docs]

@router.get("/tasks")
async def get_tasks(current_user=Depends(get_current_user), db=Depends(get_db)):
    tasks = await db.tasks.find({"user_id": current_user["id"]}).sort("due_date", 1).to_list(200)
    return serialize_list(tasks)

@router.post("/tasks", status_code=201)
async def create_task(task: TaskCreate, current_user=Depends(get_current_user), db=Depends(get_db)):
    doc = {**task.dict(), "user_id": current_user["id"], "is_completed": False, "created_at": datetime.utcnow(), "completed_at": None}
    result = await db.tasks.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

@router.put("/tasks/{task_id}")
async def update_task(task_id: str, task: TaskUpdate, current_user=Depends(get_current_user), db=Depends(get_db)):
    update_data = {k: v for k, v in task.dict().items() if v is not None}
    if task.is_completed:
        update_data["completed_at"] = datetime.utcnow()
        await db.users.update_one({"_id": ObjectId(current_user["id"])}, {"$inc": {"xp_points": 5}})
    await db.tasks.update_one({"_id": ObjectId(task_id), "user_id": current_user["id"]}, {"$set": update_data})
    return {"message": "Task updated"}

@router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    await db.tasks.delete_one({"_id": ObjectId(task_id), "user_id": current_user["id"]})
    return {"message": "Task deleted"}

@router.post("/tasks/{task_id}/complete")
async def complete_task(task_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    await db.tasks.update_one(
        {"_id": ObjectId(task_id), "user_id": current_user["id"]},
        {"$set": {"is_completed": True, "completed_at": datetime.utcnow()}}
    )
    await db.users.update_one({"_id": ObjectId(current_user["id"])}, {"$inc": {"xp_points": 5}})
    return {"message": "Task completed! +5 XP"}

@router.post("/sessions/start", status_code=201)
async def start_session(session: StudySessionCreate, current_user=Depends(get_current_user), db=Depends(get_db)):
    doc = {**session.dict(), "user_id": current_user["id"], "started_at": datetime.utcnow(), "ended_at": None, "actual_minutes": 0, "status": "active"}
    result = await db.study_sessions.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

@router.post("/sessions/end")
async def end_session(data: StudySessionEnd, current_user=Depends(get_current_user), db=Depends(get_db)):
    await db.study_sessions.update_one(
        {"_id": ObjectId(data.session_id), "user_id": current_user["id"]},
        {"$set": {"ended_at": datetime.utcnow(), "actual_minutes": data.actual_minutes, "productivity_rating": data.productivity_rating, "status": "completed"}}
    )
    hours = data.actual_minutes / 60
    await db.users.update_one({"_id": ObjectId(current_user["id"])}, {"$inc": {"total_study_hours": hours, "xp_points": int(data.actual_minutes / 5)}})
    return {"message": "Session completed", "hours_added": round(hours, 2)}

@router.get("/sessions")
async def get_sessions(current_user=Depends(get_current_user), db=Depends(get_db)):
    sessions = await db.study_sessions.find({"user_id": current_user["id"]}).sort("started_at", -1).to_list(100)
    return serialize_list(sessions)

@router.get("/goals")
async def get_goals(current_user=Depends(get_current_user), db=Depends(get_db)):
    goals = await db.goals.find({"user_id": current_user["id"]}).to_list(50)
    return serialize_list(goals)

@router.post("/goals", status_code=201)
async def create_goal(goal: GoalCreate, current_user=Depends(get_current_user), db=Depends(get_db)):
    doc = {**goal.dict(), "user_id": current_user["id"], "current_value": 0, "is_completed": False, "created_at": datetime.utcnow()}
    result = await db.goals.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

@router.get("/stats")
async def get_productivity_stats(current_user=Depends(get_current_user), db=Depends(get_db)):
    user = await db.users.find_one({"_id": ObjectId(current_user["id"])})
    total_tasks = await db.tasks.count_documents({"user_id": current_user["id"]})
    completed_tasks = await db.tasks.count_documents({"user_id": current_user["id"], "is_completed": True})
    total_sessions = await db.study_sessions.count_documents({"user_id": current_user["id"], "status": "completed"})
    pipeline = [{"$match": {"user_id": current_user["id"], "status": "completed"}}, {"$group": {"_id": None, "total_minutes": {"$sum": "$actual_minutes"}}}]
    agg = await db.study_sessions.aggregate(pipeline).to_list(1)
    total_minutes = agg[0]["total_minutes"] if agg else 0
    return {
        "total_study_hours": round(total_minutes / 60, 2),
        "study_streak": user.get("study_streak", 0),
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "task_completion_rate": round((completed_tasks / total_tasks * 100) if total_tasks > 0 else 0, 1),
        "total_sessions": total_sessions,
        "xp_points": user.get("xp_points", 0),
        "badges": user.get("badges", [])
    }

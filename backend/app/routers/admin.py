from fastapi import APIRouter, HTTPException, Depends
from bson import ObjectId
from app.core.security import get_current_user
from app.core.database import get_db

router = APIRouter(prefix="/admin", tags=["Admin"])

def serialize(doc):
    if doc:
        doc["id"] = str(doc["_id"])
        doc.pop("_id", None)
        doc.pop("password", None)
    return doc

@router.get("/users")
async def get_all_users(current_user=Depends(get_current_user), db=Depends(get_db)):
    if current_user.get("role") not in ["admin", "lecturer"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    users = await db.users.find({}).sort("created_at", -1).to_list(500)
    return [serialize(u) for u in users]

@router.put("/users/{user_id}/toggle-active")
async def toggle_user_active(user_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    new_status = not user.get("is_active", True)
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"is_active": new_status}})
    return {"message": f"User {'activated' if new_status else 'deactivated'}", "is_active": new_status}

@router.put("/users/{user_id}/role")
async def change_user_role(user_id: str, role: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    if role not in ["student", "lecturer", "admin"]:
        raise HTTPException(status_code=400, detail="Invalid role")
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"role": role}})
    return {"message": f"User role changed to {role}"}

@router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    await db.users.delete_one({"_id": ObjectId(user_id)})
    return {"message": "User deleted"}

@router.get("/stats")
async def get_system_stats(current_user=Depends(get_current_user), db=Depends(get_db)):
    if current_user.get("role") not in ["admin", "lecturer"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    return {
        "users": await db.users.count_documents({}),
        "students": await db.users.count_documents({"role": "student"}),
        "lecturers": await db.users.count_documents({"role": "lecturer"}),
        "courses": await db.courses.count_documents({}),
        "published_courses": await db.courses.count_documents({"is_published": True}),
        "enrollments": await db.enrollments.count_documents({}),
        "documents": await db.documents.count_documents({}),
        "quizzes_taken": await db.quiz_results.count_documents({}),
        "study_sessions": await db.study_sessions.count_documents({"status": "completed"}),
        "tasks": await db.tasks.count_documents({}),
        "chat_messages": await db.chat_history.count_documents({}),
    }

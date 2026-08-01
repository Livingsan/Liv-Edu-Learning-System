from fastapi import APIRouter, Depends
from datetime import datetime
from bson import ObjectId
from app.core.security import get_current_user
from app.core.database import get_db

router = APIRouter(prefix="/notifications", tags=["Notifications"])

def serialize(doc):
    if doc:
        doc["id"] = str(doc["_id"])
        doc.pop("_id", None)
    return doc

@router.get("")
async def get_notifications(current_user=Depends(get_current_user), db=Depends(get_db)):
    notifications = await db.notifications.find(
        {"user_id": current_user["id"]}
    ).sort("created_at", -1).limit(50).to_list(50)
    return [serialize(n) for n in notifications]

@router.get("/unread-count")
async def get_unread_count(current_user=Depends(get_current_user), db=Depends(get_db)):
    count = await db.notifications.count_documents({"user_id": current_user["id"], "is_read": False})
    return {"count": count}

@router.put("/{notification_id}/read")
async def mark_read(notification_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    await db.notifications.update_one(
        {"_id": ObjectId(notification_id), "user_id": current_user["id"]},
        {"$set": {"is_read": True}}
    )
    return {"message": "Marked as read"}

@router.put("/mark-all-read")
async def mark_all_read(current_user=Depends(get_current_user), db=Depends(get_db)):
    await db.notifications.update_many(
        {"user_id": current_user["id"], "is_read": False},
        {"$set": {"is_read": True}}
    )
    return {"message": "All notifications marked as read"}

@router.delete("/{notification_id}")
async def delete_notification(notification_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    await db.notifications.delete_one({"_id": ObjectId(notification_id), "user_id": current_user["id"]})
    return {"message": "Notification deleted"}

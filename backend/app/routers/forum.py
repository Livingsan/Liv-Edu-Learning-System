from fastapi import APIRouter, HTTPException, Depends
from typing import Optional, List
from datetime import datetime
from bson import ObjectId
from pydantic import BaseModel
from app.core.security import get_current_user
from app.core.database import get_db

router = APIRouter(prefix="/forum", tags=["Forum"])

def serialize(doc):
    if doc:
        doc["id"] = str(doc["_id"])
        doc.pop("_id", None)
    return doc

def serialize_list(docs):
    return [serialize(doc) for doc in docs]

class PostCreate(BaseModel):
    course_id: str
    title: str
    content: str
    category: str = "question"  # question | discussion | announcement

class ReplyCreate(BaseModel):
    post_id: str
    content: str

class PostUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None

# --- Posts ---
@router.get("/posts/{course_id}")
async def get_posts(course_id: str, db=Depends(get_db)):
    posts = await db.forum_posts.find({"course_id": course_id}).sort("created_at", -1).to_list(100)
    for p in posts:
        p["id"] = str(p["_id"])
        p.pop("_id", None)
        p["reply_count"] = await db.forum_replies.count_documents({"post_id": p["id"]})
    return posts

@router.post("/posts", status_code=201)
async def create_post(post: PostCreate, current_user=Depends(get_current_user), db=Depends(get_db)):
    doc = {
        **post.dict(),
        "author_id": current_user["id"],
        "author_name": current_user["name"],
        "author_role": current_user["role"],
        "is_resolved": False,
        "is_pinned": False,
        "upvotes": 0,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    result = await db.forum_posts.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

@router.put("/posts/{post_id}/resolve")
async def resolve_post(post_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    await db.forum_posts.update_one({"_id": ObjectId(post_id)}, {"$set": {"is_resolved": True}})
    return {"message": "Marked as resolved"}

@router.post("/posts/{post_id}/upvote")
async def upvote_post(post_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    await db.forum_posts.update_one({"_id": ObjectId(post_id)}, {"$inc": {"upvotes": 1}})
    return {"message": "Upvoted"}

@router.delete("/posts/{post_id}")
async def delete_post(post_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    post = await db.forum_posts.find_one({"_id": ObjectId(post_id)})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if post["author_id"] != current_user["id"] and current_user["role"] not in ["admin", "lecturer"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    await db.forum_posts.delete_one({"_id": ObjectId(post_id)})
    await db.forum_replies.delete_many({"post_id": post_id})
    return {"message": "Post deleted"}

# --- Replies ---
@router.get("/replies/{post_id}")
async def get_replies(post_id: str, db=Depends(get_db)):
    replies = await db.forum_replies.find({"post_id": post_id}).sort("created_at", 1).to_list(200)
    return serialize_list(replies)

@router.post("/replies", status_code=201)
async def create_reply(reply: ReplyCreate, current_user=Depends(get_current_user), db=Depends(get_db)):
    doc = {
        **reply.dict(),
        "author_id": current_user["id"],
        "author_name": current_user["name"],
        "author_role": current_user["role"],
        "is_answer": False,
        "upvotes": 0,
        "created_at": datetime.utcnow(),
    }
    result = await db.forum_replies.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)

    # Notify post author
    post = await db.forum_posts.find_one({"_id": ObjectId(reply.post_id)})
    if post and post["author_id"] != current_user["id"]:
        await db.notifications.insert_one({
            "user_id": post["author_id"],
            "title": f"New reply on your post: {post['title']}",
            "message": f"{current_user['name']} replied: {reply.content[:80]}...",
            "type": "forum",
            "is_read": False,
            "created_at": datetime.utcnow()
        })
    return doc

@router.put("/replies/{reply_id}/mark-answer")
async def mark_answer(reply_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    await db.forum_replies.update_one({"_id": ObjectId(reply_id)}, {"$set": {"is_answer": True}})
    return {"message": "Marked as answer"}

@router.delete("/replies/{reply_id}")
async def delete_reply(reply_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    reply = await db.forum_replies.find_one({"_id": ObjectId(reply_id)})
    if not reply:
        raise HTTPException(status_code=404, detail="Reply not found")
    if reply["author_id"] != current_user["id"] and current_user["role"] not in ["admin", "lecturer"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    await db.forum_replies.delete_one({"_id": ObjectId(reply_id)})
    return {"message": "Reply deleted"}

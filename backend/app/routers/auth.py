from fastapi import APIRouter, HTTPException, Depends, status
from datetime import datetime, timedelta
from bson import ObjectId
from pydantic import BaseModel
from app.models.user import UserCreate, UserLogin, UserResponse, TokenResponse, PasswordChange
from app.core.security import get_password_hash, verify_password, create_access_token, get_current_user
from app.core.database import get_db

router = APIRouter(prefix="/auth", tags=["Authentication"])

def serialize_user(user: dict) -> dict:
    user["id"] = str(user["_id"])
    user.pop("_id", None)
    user.pop("password", None)
    return user

@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(user_data: UserCreate, db=Depends(get_db)):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_password = get_password_hash(user_data.password)
    new_user = {
        "name": user_data.name,
        "email": user_data.email,
        "password": hashed_password,
        "role": user_data.role,
        "student_id": user_data.student_id,
        "department": user_data.department,
        "year_of_study": user_data.year_of_study,
        "avatar": None,
        "bio": None,
        "study_streak": 0,
        "total_study_hours": 0.0,
        "badges": [],
        "xp_points": 0,
        "is_active": True,
        "created_at": datetime.utcnow(),
        "last_login": datetime.utcnow(),
    }

    result = await db.users.insert_one(new_user)
    new_user["_id"] = result.inserted_id

    token = create_access_token({"sub": str(result.inserted_id), "role": user_data.role})
    user_resp = serialize_user(new_user)

    # Create welcome notification
    await db.notifications.insert_one({
        "user_id": str(result.inserted_id),
        "title": "Welcome to Smart AI Learning System! 🎉",
        "message": f"Hi {user_data.name}, your account has been created successfully. Start exploring courses and AI features!",
        "type": "welcome",
        "is_read": False,
        "created_at": datetime.utcnow()
    })

    return {"access_token": token, "token_type": "bearer", "user": user_resp}

@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin, db=Depends(get_db)):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not user.get("is_active", True):
        raise HTTPException(status_code=403, detail="Account is disabled")

    await db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"last_login": datetime.utcnow()}}
    )

    # Update study streak
    last_login = user.get("last_active_date")
    today = datetime.utcnow().date()
    if last_login:
        last_date = last_login.date() if isinstance(last_login, datetime) else today
        if (today - last_date).days == 1:
            await db.users.update_one({"_id": user["_id"]}, {"$inc": {"study_streak": 1}})
        elif (today - last_date).days > 1:
            await db.users.update_one({"_id": user["_id"]}, {"$set": {"study_streak": 1}})
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"last_active_date": datetime.utcnow()}})

    token = create_access_token({"sub": str(user["_id"]), "role": user["role"]})
    user_resp = serialize_user(dict(user))
    return {"access_token": token, "token_type": "bearer", "user": user_resp}

@router.get("/me", response_model=UserResponse)
async def get_me(current_user=Depends(get_current_user)):
    return current_user

@router.put("/change-password")
async def change_password(data: PasswordChange, current_user=Depends(get_current_user), db=Depends(get_db)):
    user = await db.users.find_one({"_id": ObjectId(current_user["id"])})
    if not verify_password(data.current_password, user["password"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    await db.users.update_one(
        {"_id": ObjectId(current_user["id"])},
        {"$set": {"password": get_password_hash(data.new_password)}}
    )
    return {"message": "Password changed successfully"}

@router.put("/profile")
async def update_profile(data: dict, current_user=Depends(get_current_user), db=Depends(get_db)):
    allowed_fields = ["name", "department", "year_of_study", "bio", "avatar"]
    update_data = {k: v for k, v in data.items() if k in allowed_fields}
    if update_data:
        await db.users.update_one({"_id": ObjectId(current_user["id"])}, {"$set": update_data})
    updated = await db.users.find_one({"_id": ObjectId(current_user["id"])})
    updated["id"] = str(updated["_id"])
    updated.pop("_id")
    updated.pop("password", None)
    return updated

class ForgotPasswordVerify(BaseModel):
    email: str

class ForgotPasswordReset(BaseModel):
    email: str
    new_password: str

@router.post("/forgot-password/verify")
async def forgot_password_verify(data: ForgotPasswordVerify, db=Depends(get_db)):
    user = await db.users.find_one({"email": data.email})
    if not user:
        raise HTTPException(status_code=404, detail="No account found with this email address")
    return {"message": "Email verified", "email": data.email}

@router.post("/forgot-password/reset")
async def forgot_password_reset(data: ForgotPasswordReset, db=Depends(get_db)):
    user = await db.users.find_one({"email": data.email})
    if not user:
        raise HTTPException(status_code=404, detail="No account found with this email address")
    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    await db.users.update_one(
        {"email": data.email},
        {"$set": {"password": get_password_hash(data.new_password)}}
    )
    return {"message": "Password reset successfully"}

import asyncio
import hashlib
import secrets
import smtplib
from email.message import EmailMessage
from fastapi import APIRouter, HTTPException, Depends, status
from datetime import datetime, timedelta
from bson import ObjectId
from pydantic import BaseModel, EmailStr, Field
from app.core.config import settings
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
    email: EmailStr

class ForgotPasswordReset(BaseModel):
    email: EmailStr
    token: str = Field(min_length=32, max_length=128)
    new_password: str = Field(min_length=6)

def send_password_reset_email(email: str, token: str) -> None:
    message = EmailMessage()
    message["Subject"] = "LIV Edu password reset"
    message["From"] = settings.SMTP_FROM_EMAIL
    message["To"] = email
    message.set_content(
        "Use this one-time code to reset your LIV Edu password:\n\n"
        f"{token}\n\n"
        "The code expires in 30 minutes. If you did not request a reset, ignore this email."
    )

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
        if settings.SMTP_USE_STARTTLS:
            server.starttls()
        if settings.SMTP_USERNAME:
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD or "")
        server.send_message(message)

@router.post("/forgot-password/verify")
async def forgot_password_verify(data: ForgotPasswordVerify, db=Depends(get_db)):
    if not settings.SMTP_HOST or not settings.SMTP_FROM_EMAIL:
        raise HTTPException(status_code=503, detail="Password reset email is not configured")

    user = await db.users.find_one({"email": data.email})
    if user:
        now = datetime.utcnow()
        last_request = user.get("password_reset_requested_at")
        if isinstance(last_request, datetime) and now - last_request < timedelta(minutes=1):
            return {"message": "If an account exists, password reset instructions have been sent."}

        token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
        await db.users.update_one(
            {"_id": user["_id"]},
            {"$set": {
                "password_reset_token": token_hash,
                "password_reset_expires_at": now + timedelta(minutes=30),
                "password_reset_requested_at": now,
            }},
        )
        try:
            await asyncio.to_thread(send_password_reset_email, data.email, token)
        except (smtplib.SMTPException, OSError) as exc:
            await db.users.update_one(
                {"_id": user["_id"], "password_reset_token": token_hash},
                {"$unset": {
                    "password_reset_token": "",
                    "password_reset_expires_at": "",
                    "password_reset_requested_at": "",
                }},
            )
            raise HTTPException(status_code=503, detail="Unable to send password reset email") from exc

    return {"message": "If an account exists, password reset instructions have been sent."}

@router.post("/forgot-password/reset")
async def forgot_password_reset(data: ForgotPasswordReset, db=Depends(get_db)):
    token_hash = hashlib.sha256(data.token.encode("utf-8")).hexdigest()
    result = await db.users.update_one(
        {
            "email": data.email,
            "password_reset_token": token_hash,
            "password_reset_expires_at": {"$gt": datetime.utcnow()},
        },
        {
            "$set": {"password": get_password_hash(data.new_password)},
            "$unset": {
                "password_reset_token": "",
                "password_reset_expires_at": "",
                "password_reset_requested_at": "",
            },
        },
    )
    if result.matched_count != 1:
        raise HTTPException(status_code=400, detail="Invalid or expired password reset code")
    return {"message": "Password reset successfully"}

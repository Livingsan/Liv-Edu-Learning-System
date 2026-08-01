from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime
from bson import ObjectId

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "student"  # student | lecturer | admin
    student_id: Optional[str] = None
    department: Optional[str] = None
    year_of_study: Optional[int] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    name: Optional[str] = None
    department: Optional[str] = None
    year_of_study: Optional[int] = None
    avatar: Optional[str] = None
    bio: Optional[str] = None

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    student_id: Optional[str] = None
    department: Optional[str] = None
    year_of_study: Optional[int] = None
    avatar: Optional[str] = None
    bio: Optional[str] = None
    study_streak: int = 0
    total_study_hours: float = 0.0
    badges: List[str] = []
    xp_points: int = 0
    created_at: Optional[datetime] = None
    is_active: bool = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class PasswordReset(BaseModel):
    email: EmailStr

class PasswordChange(BaseModel):
    current_password: str
    new_password: str

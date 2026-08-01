from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    priority: str = "medium"  # low | medium | high | urgent
    category: str = "general"  # general | study | assignment | exam | personal
    course_id: Optional[str] = None
    estimated_minutes: int = 30

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    priority: Optional[str] = None
    category: Optional[str] = None
    is_completed: Optional[bool] = None
    estimated_minutes: Optional[int] = None

class StudySessionCreate(BaseModel):
    subject: str
    course_id: Optional[str] = None
    planned_minutes: int = 25
    notes: Optional[str] = None
    session_type: str = "pomodoro"  # pomodoro | deep_work | review

class StudySessionEnd(BaseModel):
    session_id: str
    actual_minutes: int
    productivity_rating: int  # 1-5
    notes: Optional[str] = None

class GoalCreate(BaseModel):
    title: str
    description: Optional[str] = None
    target_date: datetime
    target_value: float
    unit: str = "hours"  # hours | tasks | score
    category: str = "study"

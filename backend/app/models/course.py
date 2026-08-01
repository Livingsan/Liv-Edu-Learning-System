from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class CourseCreate(BaseModel):
    title: str
    description: str
    category: str
    level: str = "beginner"  # beginner | intermediate | advanced
    thumbnail: Optional[str] = None
    tags: List[str] = []
    number_of_lessons: int = 0

class CourseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    level: Optional[str] = None
    thumbnail: Optional[str] = None
    tags: Optional[List[str]] = None
    is_published: Optional[bool] = None

class LessonCreate(BaseModel):
    title: str
    content: str
    course_id: str
    order: int = 0
    video_url: Optional[str] = None
    duration_minutes: int = 0
    resources: List[str] = []

class LessonUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    order: Optional[int] = None
    video_url: Optional[str] = None
    duration_minutes: Optional[int] = None
    resources: Optional[List[str]] = None

class AssignmentCreate(BaseModel):
    title: str
    description: str
    course_id: str
    due_date: datetime
    max_marks: float = 100.0
    submission_type: str = "file"  # file | text | link
    instructions: Optional[str] = None

class AssignmentSubmit(BaseModel):
    assignment_id: str
    content: Optional[str] = None
    file_url: Optional[str] = None
    notes: Optional[str] = None

class EnrollmentCreate(BaseModel):
    course_id: str

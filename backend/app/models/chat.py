from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class ChatMessage(BaseModel):
    content: str
    subject: Optional[str] = None  # math | programming | science | general
    document_id: Optional[str] = None  # For RAG context

class ChatHistoryItem(BaseModel):
    role: str  # user | assistant
    content: str
    timestamp: datetime

class RAGQueryRequest(BaseModel):
    query: str
    document_ids: Optional[List[str]] = None
    top_k: int = 5

class SummarizeRequest(BaseModel):
    document_id: Optional[str] = None
    text: Optional[str] = None
    summary_type: str = "comprehensive"  # comprehensive | key_points | flashcards | revision
    language: str = "en"

class TimetableRequest(BaseModel):
    exam_dates: List[Dict[str, Any]] = []
    available_hours_per_day: int = 6
    weak_subjects: List[str] = []
    assignment_deadlines: List[Dict[str, Any]] = []
    study_start_date: Optional[str] = None
    study_end_date: Optional[str] = None
    preferred_study_times: List[str] = ["morning", "evening"]

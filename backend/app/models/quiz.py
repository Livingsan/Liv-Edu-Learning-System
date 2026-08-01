from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class QuizQuestion(BaseModel):
    question: str
    question_type: str  # mcq | true_false | short_answer
    options: Optional[List[str]] = None
    correct_answer: str
    explanation: Optional[str] = None

class QuizGenerateRequest(BaseModel):
    document_id: Optional[str] = None
    topic: Optional[str] = None
    num_questions: int = 10
    question_types: List[str] = ["mcq", "true_false"]
    difficulty: str = "medium"

class QuizSubmitRequest(BaseModel):
    quiz_id: str
    answers: Dict[str, str]  # question_index -> answer
    time_taken_seconds: int

class QuizResultResponse(BaseModel):
    quiz_id: str
    score: float
    total_questions: int
    correct_answers: int
    time_taken_seconds: int
    detailed_results: List[Dict[str, Any]]
    grade: str
    feedback: str
    created_at: datetime

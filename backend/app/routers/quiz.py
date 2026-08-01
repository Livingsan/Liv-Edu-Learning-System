from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from bson import ObjectId
from app.models.quiz import QuizGenerateRequest, QuizSubmitRequest
from app.core.security import get_current_user
from app.core.database import get_db
from app.services.ai_service import ai_service

router = APIRouter(prefix="/quiz", tags=["Quiz"])

def serialize(doc):
    if doc:
        doc["id"] = str(doc["_id"])
        doc.pop("_id", None)
    return doc

@router.post("/generate")
async def generate_quiz(request: QuizGenerateRequest, current_user=Depends(get_current_user), db=Depends(get_db)):
    text = ""
    topic_name = request.topic or "General"

    if request.document_id:
        from app.services.rag_service import rag_service
        import os
        doc = await db.documents.find_one({"_id": ObjectId(request.document_id), "user_id": current_user["id"]})
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found")
        file_path = doc.get("file_path", "")
        if file_path and os.path.exists(file_path) and doc.get("file_type") == "pdf":
            text = rag_service.extract_text_from_pdf(file_path)
        else:
            text = doc.get("extracted_text", "")
        topic_name = doc.get("original_name", "Document")
    elif request.topic:
        text = f"Generate quiz questions about the topic: {request.topic}. Include comprehensive coverage of the subject."

    if not text:
        raise HTTPException(status_code=400, detail="Provide a document_id or topic")

    questions = await ai_service.generate_quiz(text, request.num_questions, request.difficulty, request.question_types)
    if not questions:
        raise HTTPException(status_code=500, detail="Quiz generation failed. Please try again.")

    quiz_doc = {
        "user_id": current_user["id"],
        "topic": topic_name,
        "document_id": request.document_id,
        "questions": questions,
        "num_questions": len(questions),
        "difficulty": request.difficulty,
        "question_types": request.question_types,
        "created_at": datetime.utcnow(),
        "is_completed": False,
        "score": None,
        "time_taken": None
    }
    result = await db.quizzes.insert_one(quiz_doc)
    quiz_doc["id"] = str(result.inserted_id)
    quiz_doc.pop("_id", None)
    return quiz_doc

@router.post("/submit")
async def submit_quiz(request: QuizSubmitRequest, current_user=Depends(get_current_user), db=Depends(get_db)):
    quiz = await db.quizzes.find_one({"_id": ObjectId(request.quiz_id), "user_id": current_user["id"]})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")

    questions = quiz.get("questions", [])
    correct = 0
    detailed = []

    for i, q in enumerate(questions):
        user_answer = request.answers.get(str(i), "").strip().lower()
        correct_answer = q.get("correct_answer", "").strip().lower()
        is_correct = user_answer == correct_answer or user_answer in correct_answer or correct_answer in user_answer
        if is_correct:
            correct += 1
        detailed.append({
            "question": q.get("question"),
            "user_answer": request.answers.get(str(i), ""),
            "correct_answer": q.get("correct_answer"),
            "is_correct": is_correct,
            "explanation": q.get("explanation", "")
        })

    score = (correct / len(questions)) * 100 if questions else 0
    grade = "A+" if score >= 90 else "A" if score >= 80 else "B" if score >= 70 else "C" if score >= 60 else "D" if score >= 50 else "F"
    feedback = "Excellent work! 🌟" if score >= 90 else "Great job! 👍" if score >= 70 else "Good effort! Keep practicing." if score >= 50 else "Need more revision. Don't give up! 💪"

    result_doc = {
        "user_id": current_user["id"],
        "quiz_id": request.quiz_id,
        "topic": quiz.get("topic"),
        "score": round(score, 1),
        "grade": grade,
        "correct_answers": correct,
        "total_questions": len(questions),
        "time_taken_seconds": request.time_taken_seconds,
        "detailed_results": detailed,
        "feedback": feedback,
        "created_at": datetime.utcnow()
    }
    await db.quiz_results.insert_one(result_doc)
    await db.quizzes.update_one({"_id": ObjectId(request.quiz_id)}, {"$set": {"is_completed": True, "score": score}})
    await db.users.update_one({"_id": ObjectId(current_user["id"])}, {"$inc": {"xp_points": int(score / 10)}})

    return {
        "score": round(score, 1),
        "grade": grade,
        "correct_answers": correct,
        "total_questions": len(questions),
        "time_taken_seconds": request.time_taken_seconds,
        "detailed_results": detailed,
        "feedback": feedback
    }

@router.get("/history")
async def get_quiz_history(current_user=Depends(get_current_user), db=Depends(get_db)):
    results = await db.quiz_results.find({"user_id": current_user["id"]}).sort("created_at", -1).limit(20).to_list(20)
    return [serialize(r) for r in results]

@router.get("/my-quizzes")
async def get_my_quizzes(current_user=Depends(get_current_user), db=Depends(get_db)):
    quizzes = await db.quizzes.find({"user_id": current_user["id"]}).sort("created_at", -1).limit(20).to_list(20)
    return [serialize(q) for q in quizzes]

@router.get("/{quiz_id}")
async def get_quiz(quiz_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    quiz = await db.quizzes.find_one({"_id": ObjectId(quiz_id), "user_id": current_user["id"]})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return serialize(quiz)

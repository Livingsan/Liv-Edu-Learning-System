from fastapi import APIRouter, Depends
from datetime import datetime, timedelta
from bson import ObjectId
from app.core.security import get_current_user, get_current_lecturer
from app.core.database import get_db

router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("/student")
async def get_student_analytics(current_user=Depends(get_current_user), db=Depends(get_db)):
    uid = current_user["id"]
    user = await db.users.find_one({"_id": ObjectId(uid)})

    # Study hours last 7 days
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    sessions = await db.study_sessions.find({"user_id": uid, "started_at": {"$gte": seven_days_ago}}).to_list(200)
    study_by_day = {}
    for s in sessions:
        day = s["started_at"].strftime("%a")
        study_by_day[day] = study_by_day.get(day, 0) + s.get("actual_minutes", 0) / 60

    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    study_hours_chart = [{"day": d, "hours": round(study_by_day.get(d, 0), 2)} for d in days]

    # Quiz performance
    quiz_results = await db.quiz_results.find({"user_id": uid}).sort("created_at", -1).limit(10).to_list(10)
    quiz_chart = [{"topic": q.get("topic", "Quiz"), "score": q.get("score", 0)} for q in quiz_results]

    # Subject breakdown from sessions
    subject_data = {}
    all_sessions = await db.study_sessions.find({"user_id": uid, "status": "completed"}).to_list(500)
    for s in all_sessions:
        subj = s.get("subject", "General")
        subject_data[subj] = subject_data.get(subj, 0) + s.get("actual_minutes", 0)

    subject_chart = [{"subject": k, "minutes": v} for k, v in subject_data.items()]

    # Task stats
    total_tasks = await db.tasks.count_documents({"user_id": uid})
    done_tasks = await db.tasks.count_documents({"user_id": uid, "is_completed": True})

    # Course progress
    enrollments = await db.enrollments.find({"student_id": uid}).to_list(20)
    avg_progress = sum(e.get("progress", 0) for e in enrollments) / len(enrollments) if enrollments else 0

    return {
        "study_hours_chart": study_hours_chart,
        "quiz_performance": quiz_chart,
        "subject_breakdown": subject_chart,
        "total_study_hours": round(user.get("total_study_hours", 0), 2),
        "study_streak": user.get("study_streak", 0),
        "xp_points": user.get("xp_points", 0),
        "badges": user.get("badges", []),
        "task_completion_rate": round((done_tasks / total_tasks * 100) if total_tasks > 0 else 0, 1),
        "courses_enrolled": len(enrollments),
        "avg_course_progress": round(avg_progress, 1),
        "total_quizzes": len(quiz_results)
    }

@router.get("/lecturer")
async def get_lecturer_analytics(current_user=Depends(get_current_lecturer), db=Depends(get_db)):
    lid = current_user["id"]
    courses = await db.courses.find({"lecturer_id": lid}).to_list(50)
    course_ids = [str(c["_id"]) for c in courses]

    total_students = await db.enrollments.count_documents({"course_id": {"$in": course_ids}})
    total_assignments = await db.assignments.count_documents({"course_id": {"$in": course_ids}})
    total_submissions = await db.submissions.count_documents({"assignment_id": {"$exists": True}})

    # Per-course stats
    course_stats = []
    for c in courses:
        cid = str(c["_id"])
        enrolled = await db.enrollments.count_documents({"course_id": cid})
        submissions = await db.submissions.count_documents({"course_id": cid})
        enrollments = await db.enrollments.find({"course_id": cid}).to_list(500)
        avg_progress = sum(e.get("progress", 0) for e in enrollments) / len(enrollments) if enrollments else 0
        course_stats.append({
            "course_id": cid,
            "title": c.get("title"),
            "enrolled_students": enrolled,
            "submissions": submissions,
            "avg_progress": round(avg_progress, 1)
        })

    # Graded submissions with marks
    graded = await db.submissions.find({"marks": {"$ne": None}}).to_list(200)
    avg_marks = sum(s.get("marks", 0) for s in graded) / len(graded) if graded else 0

    return {
        "total_courses": len(courses),
        "total_students": total_students,
        "total_assignments": total_assignments,
        "total_submissions": total_submissions,
        "average_marks": round(avg_marks, 1),
        "course_stats": course_stats,
        "engagement_rate": round((total_submissions / max(total_assignments * total_students, 1)) * 100, 1)
    }

@router.get("/admin")
async def get_admin_analytics(current_user=Depends(get_current_user), db=Depends(get_db)):
    total_users = await db.users.count_documents({})
    total_students = await db.users.count_documents({"role": "student"})
    total_lecturers = await db.users.count_documents({"role": "lecturer"})
    total_courses = await db.courses.count_documents({})
    total_docs = await db.documents.count_documents({})
    total_quizzes = await db.quiz_results.count_documents({})
    total_sessions = await db.study_sessions.count_documents({"status": "completed"})
    recent_users = await db.users.find({}).sort("created_at", -1).limit(5).to_list(5)
    for u in recent_users:
        u["id"] = str(u["_id"])
        u.pop("_id", None)
        u.pop("password", None)
    return {
        "total_users": total_users,
        "total_students": total_students,
        "total_lecturers": total_lecturers,
        "total_courses": total_courses,
        "total_documents": total_docs,
        "total_quizzes": total_quizzes,
        "total_study_sessions": total_sessions,
        "recent_users": recent_users
    }

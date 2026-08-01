from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from typing import Optional, List
from datetime import datetime
from bson import ObjectId
import os, shutil, uuid
from app.models.course import CourseCreate, CourseUpdate, LessonCreate, AssignmentCreate, AssignmentSubmit, EnrollmentCreate
from app.core.security import get_current_user, get_current_lecturer
from app.core.database import get_db
from app.core.config import settings

router = APIRouter(prefix="/courses", tags=["Courses"])

def serialize(doc):
    if doc:
        doc["id"] = str(doc["_id"])
        doc.pop("_id", None)
    return doc

def serialize_list(docs):
    return [serialize(doc) for doc in docs]

@router.get("")
async def get_courses(
    category: Optional[str] = None,
    level: Optional[str] = None,
    search: Optional[str] = None,
    db=Depends(get_db)
):
    query = {"is_published": True}
    if category:
        query["category"] = category
    if level:
        query["level"] = level
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}},
            {"tags": {"$in": [search]}}
        ]
    courses = await db.courses.find(query).to_list(100)
    for c in courses:
        c["id"] = str(c["_id"])
        c.pop("_id", None)
        # Enrollment count
        c["enrollment_count"] = await db.enrollments.count_documents({"course_id": c["id"]})
        c["lesson_count"] = await db.lessons.count_documents({"course_id": c["id"]})
    return courses

@router.post("", status_code=201)
async def create_course(course: CourseCreate, current_user=Depends(get_current_lecturer), db=Depends(get_db)):
    doc = {
        **course.dict(),
        "lecturer_id": current_user["id"],
        "lecturer_name": current_user["name"],
        "is_published": True,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
        "enrollment_count": 0,
        "rating": 0.0,
    }
    result = await db.courses.insert_one(doc)
    course_id = str(result.inserted_id)
    doc["id"] = course_id
    doc.pop("_id", None)
    
    if course.number_of_lessons > 0:
        lessons = []
        now = datetime.utcnow()
        for i in range(course.number_of_lessons):
            lessons.append({
                "title": f"Lesson {i+1}",
                "content": "",
                "course_id": course_id,
                "order": i,
                "video_url": None,
                "duration_minutes": 0,
                "resources": [],
                "created_at": now,
                "lecturer_id": current_user["id"]
            })
        await db.lessons.insert_many(lessons)
        
    return doc

@router.get("/my-courses")
async def get_my_courses(current_user=Depends(get_current_user), db=Depends(get_db)):
    if current_user["role"] in ["lecturer", "admin"]:
        courses = await db.courses.find({"lecturer_id": current_user["id"]}).to_list(100)
    else:
        enrollments = await db.enrollments.find({"student_id": current_user["id"]}).to_list(100)
        course_ids = [e["course_id"] for e in enrollments]
        courses = await db.courses.find({"_id": {"$in": [ObjectId(cid) for cid in course_ids]}}).to_list(100)
    return serialize_list(courses)

@router.get("/{course_id}")
async def get_course(course_id: str, db=Depends(get_db)):
    course = await db.courses.find_one({"_id": ObjectId(course_id)})
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    course = serialize(course)
    course["lessons"] = serialize_list(await db.lessons.find({"course_id": course_id}).sort("order", 1).to_list(100))
    course["assignments"] = serialize_list(await db.assignments.find({"course_id": course_id}).to_list(50))
    return course

@router.put("/{course_id}")
async def update_course(course_id: str, course: CourseUpdate, current_user=Depends(get_current_lecturer), db=Depends(get_db)):
    update_data = {k: v for k, v in course.dict().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()
    await db.courses.update_one({"_id": ObjectId(course_id)}, {"$set": update_data})
    return {"message": "Course updated"}

@router.delete("/{course_id}")
async def delete_course(course_id: str, current_user=Depends(get_current_lecturer), db=Depends(get_db)):
    await db.courses.delete_one({"_id": ObjectId(course_id)})
    await db.lessons.delete_many({"course_id": course_id})
    return {"message": "Course deleted"}

@router.post("/{course_id}/publish")
async def publish_course(course_id: str, current_user=Depends(get_current_lecturer), db=Depends(get_db)):
    await db.courses.update_one({"_id": ObjectId(course_id)}, {"$set": {"is_published": True}})
    return {"message": "Course published"}

@router.post("/enroll")
async def enroll_course(enrollment: EnrollmentCreate, current_user=Depends(get_current_user), db=Depends(get_db)):
    existing = await db.enrollments.find_one({"course_id": enrollment.course_id, "student_id": current_user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Already enrolled")
    await db.enrollments.insert_one({
        "course_id": enrollment.course_id,
        "student_id": current_user["id"],
        "student_name": current_user["name"],
        "enrolled_at": datetime.utcnow(),
        "progress": 0,
        "completed_lessons": []
    })
    await db.courses.update_one({"_id": ObjectId(enrollment.course_id)}, {"$inc": {"enrollment_count": 1}})
    return {"message": "Enrolled successfully"}

@router.post("/upload-material")
async def upload_material(file: UploadFile = File(...), current_user=Depends(get_current_lecturer)):
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    ext = os.path.splitext(file.filename)[1].lower()
    file_id = str(uuid.uuid4())
    filename = f"{file_id}{ext}"
    file_path = os.path.join(settings.UPLOAD_DIR, filename)
    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)
    return {"url": f"/uploads/{filename}", "name": file.filename, "type": ext}

# Lessons
@router.post("/lessons/create", status_code=201)
async def create_lesson(lesson: LessonCreate, current_user=Depends(get_current_lecturer), db=Depends(get_db)):
    doc = {**lesson.dict(), "created_at": datetime.utcnow(), "lecturer_id": current_user["id"]}
    result = await db.lessons.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

from app.models.course import LessonUpdate

@router.put("/lessons/{lesson_id}")
async def update_lesson(lesson_id: str, lesson: LessonUpdate, current_user=Depends(get_current_lecturer), db=Depends(get_db)):
    update_data = {k: v for k, v in lesson.dict().items() if v is not None}
    if not update_data:
        return {"message": "Nothing to update"}
    await db.lessons.update_one({"_id": ObjectId(lesson_id)}, {"$set": update_data})
    return {"message": "Lesson updated successfully"}

@router.delete("/lessons/{lesson_id}")
async def delete_lesson(lesson_id: str, current_user=Depends(get_current_lecturer), db=Depends(get_db)):
    lesson = await db.lessons.find_one({"_id": ObjectId(lesson_id)})
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    # Only course owner or admin can delete
    if current_user["role"] != "admin":
        course = await db.courses.find_one({"_id": ObjectId(lesson["course_id"])})
        if not course or course.get("lecturer_id") != current_user["id"]:
            raise HTTPException(status_code=403, detail="Not authorized to delete this lesson")
    await db.lessons.delete_one({"_id": ObjectId(lesson_id)})
    return {"message": "Lesson deleted"}

@router.put("/lessons/{lesson_id}/complete")
async def complete_lesson(lesson_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    lesson = await db.lessons.find_one({"_id": ObjectId(lesson_id)})
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    await db.enrollments.update_one(
        {"course_id": lesson["course_id"], "student_id": current_user["id"]},
        {"$addToSet": {"completed_lessons": lesson_id}}
    )
    total = await db.lessons.count_documents({"course_id": lesson["course_id"]})
    enrollment = await db.enrollments.find_one({"course_id": lesson["course_id"], "student_id": current_user["id"]})
    completed = len(enrollment.get("completed_lessons", []) if enrollment else [])
    progress = int((completed / total) * 100) if total > 0 else 0
    await db.enrollments.update_one(
        {"course_id": lesson["course_id"], "student_id": current_user["id"]},
        {"$set": {"progress": progress}}
    )
    await db.users.update_one({"_id": ObjectId(current_user["id"])}, {"$inc": {"xp_points": 10}})
    return {"message": "Lesson completed", "progress": progress}

# Assignments
@router.post("/assignments/create", status_code=201)
async def create_assignment(assignment: AssignmentCreate, current_user=Depends(get_current_lecturer), db=Depends(get_db)):
    doc = {**assignment.dict(), "created_at": datetime.utcnow(), "lecturer_id": current_user["id"]}
    result = await db.assignments.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)

    # Notify enrolled students
    enrollments = await db.enrollments.find({"course_id": assignment.course_id}).to_list(500)
    for enr in enrollments:
        await db.notifications.insert_one({
            "user_id": enr["student_id"],
            "title": f"New Assignment: {assignment.title}",
            "message": f"A new assignment has been posted. Due: {assignment.due_date.strftime('%Y-%m-%d')}",
            "type": "assignment",
            "is_read": False,
            "created_at": datetime.utcnow()
        })
    return doc

@router.post("/assignments/submit")
async def submit_assignment(submission: AssignmentSubmit, current_user=Depends(get_current_user), db=Depends(get_db)):
    doc = {
        **submission.dict(),
        "student_id": current_user["id"],
        "student_name": current_user["name"],
        "submitted_at": datetime.utcnow(),
        "status": "submitted",
        "marks": None,
        "feedback": None
    }
    await db.submissions.insert_one(doc)
    return {"message": "Assignment submitted successfully"}

@router.get("/assignments/{assignment_id}/submissions")
async def get_submissions(assignment_id: str, current_user=Depends(get_current_lecturer), db=Depends(get_db)):
    submissions = await db.submissions.find({"assignment_id": assignment_id}).to_list(500)
    return serialize_list(submissions)

@router.put("/submissions/{submission_id}/grade")
async def grade_submission(submission_id: str, marks: float, feedback: str, current_user=Depends(get_current_lecturer), db=Depends(get_db)):
    await db.submissions.update_one(
        {"_id": ObjectId(submission_id)},
        {"$set": {"marks": marks, "feedback": feedback, "status": "graded", "graded_at": datetime.utcnow()}}
    )
    return {"message": "Submission graded"}

"""
Sample Data Seeder for LIV Edu
Run: python seed_data.py
This creates sample courses, a lecturer, and a student account.
"""
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime
import os
import hashlib
from dotenv import load_dotenv

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "ai_learning_system")

def hash_password(password: str) -> str:
    """Simple hash using sha256 - same as what passlib bcrypt produces in format"""
    import bcrypt
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt(12)).decode('utf-8')

SAMPLE_COURSES = [
    {
        "title": "Python for Beginners",
        "description": "A complete introduction to Python programming. Learn variables, loops, functions, and object-oriented programming from scratch.",
        "category": "Programming",
        "level": "beginner",
        "tags": ["python", "programming", "beginner"],
        "lessons": [
            {"title": "Introduction to Python & Setup", "content": "Welcome to Python! In this lesson we'll set up your environment and write your first Hello World program."},
            {"title": "Variables and Data Types", "content": "Learn about strings, integers, floats, and booleans in Python."},
            {"title": "Control Flow - If/Else & Loops", "content": "Master if-else conditions and for/while loops."},
            {"title": "Functions and Modules", "content": "How to write reusable functions and import Python modules."},
            {"title": "Object-Oriented Programming", "content": "Introduction to classes, objects, inheritance and polymorphism."},
        ]
    },
    {
        "title": "Machine Learning Fundamentals",
        "description": "Dive into core ML concepts including supervised learning, regression, classification, and model evaluation. Hands-on with scikit-learn.",
        "category": "AI/ML",
        "level": "intermediate",
        "tags": ["machine learning", "python", "scikit-learn", "AI"],
        "lessons": [
            {"title": "What is Machine Learning?", "content": "Overview of supervised, unsupervised, and reinforcement learning."},
            {"title": "Linear Regression", "content": "Predict continuous values using linear regression from scratch."},
            {"title": "Classification Algorithms", "content": "Decision trees, KNN, and logistic regression explained."},
            {"title": "Model Evaluation & Metrics", "content": "Accuracy, precision, recall, F1 score, and confusion matrix."},
            {"title": "Neural Networks Basics", "content": "Introduction to perceptrons and basic neural network architecture."},
        ]
    },
    {
        "title": "Web Development with React",
        "description": "Build modern, responsive web applications using React 18. Covers components, hooks, routing, and state management.",
        "category": "Programming",
        "level": "intermediate",
        "tags": ["react", "javascript", "frontend", "web"],
        "lessons": [
            {"title": "React Components & JSX", "content": "Understand functional components and how to write JSX."},
            {"title": "State & Props", "content": "Managing component state with useState and passing props."},
            {"title": "useEffect & Lifecycle", "content": "Side effects, API calls, and component lifecycle."},
            {"title": "React Router", "content": "Build a multi-page app with React Router DOM."},
            {"title": "Context & Global State", "content": "Share state across components using Context API."},
        ]
    },
    {
        "title": "Database Design & SQL",
        "description": "Master relational database design, normalization, and SQL queries. Learn to design efficient schemas for real-world applications.",
        "category": "Database",
        "level": "beginner",
        "tags": ["sql", "database", "mysql", "postgresql"],
        "lessons": [
            {"title": "Introduction to Databases", "content": "What are databases? RDBMS vs NoSQL overview."},
            {"title": "SQL Basics - SELECT & Filtering", "content": "Write SELECT queries with WHERE, ORDER BY, and LIMIT."},
            {"title": "Joins and Relationships", "content": "INNER JOIN, LEFT JOIN, and understanding foreign keys."},
            {"title": "Database Design & Normalization", "content": "1NF, 2NF, 3NF explained with practical examples."},
            {"title": "Indexes and Performance", "content": "How indexes work and when to use them for faster queries."},
        ]
    },
    {
        "title": "Advanced Data Structures & Algorithms",
        "description": "Prepare for technical interviews with comprehensive coverage of arrays, linked lists, trees, graphs, sorting, and dynamic programming.",
        "category": "Programming",
        "level": "advanced",
        "tags": ["algorithms", "data structures", "interview", "computer science"],
        "lessons": [
            {"title": "Arrays and Hash Maps", "content": "Two-pointer technique, sliding window, and hash map problems."},
            {"title": "Linked Lists", "content": "Singly, doubly linked lists — reversal, cycle detection."},
            {"title": "Trees and BST", "content": "Binary trees, BST operations, DFS, BFS traversal."},
            {"title": "Graph Algorithms", "content": "Dijkstra, BFS, DFS, topological sort explained."},
            {"title": "Dynamic Programming", "content": "Memoization, tabulation, and classic DP problems."},
        ]
    },
    {
        "title": "Business Analytics & Data Visualization",
        "description": "Learn how to analyze business data and create compelling visualizations with Python, Pandas, and Matplotlib to drive data-driven decisions.",
        "category": "Business",
        "level": "beginner",
        "tags": ["analytics", "pandas", "matplotlib", "business", "data"],
        "lessons": [
            {"title": "Introduction to Data Analytics", "content": "Role of a data analyst, tools, and the analytics workflow."},
            {"title": "Pandas for Data Analysis", "content": "DataFrames, groupby, merge, and data cleaning techniques."},
            {"title": "Data Visualization with Matplotlib", "content": "Line charts, bar charts, scatter plots, and histograms."},
            {"title": "Business KPIs & Dashboards", "content": "Defining KPIs and building executive dashboards."},
            {"title": "Case Study: Sales Analytics", "content": "End-to-end analysis of a sales dataset with insights."},
        ]
    },
]

async def seed():
    client = AsyncIOMotorClient(MONGODB_URL)
    db = client[DATABASE_NAME]

    print("Starting LIV Edu data seeder...")

    # Create lecturer account
    existing_lecturer = await db.users.find_one({"email": "lecturer@liveedu.com"})
    if existing_lecturer:
        lecturer_id = str(existing_lecturer["_id"])
        lecturer_name = existing_lecturer["name"]
        print(f"[OK] Lecturer already exists: {lecturer_name}")
    else:
        lecturer_doc = {
            "name": "Dr. Sarah Johnson",
            "email": "lecturer@liveedu.com",
            "password": hash_password("lecturer123"),
            "role": "lecturer",
            "xp_points": 500,
            "streak_days": 15,
            "created_at": datetime.utcnow(),
        }
        result = await db.users.insert_one(lecturer_doc)
        lecturer_id = str(result.inserted_id)
        lecturer_name = lecturer_doc["name"]
        print(f"[OK] Created lecturer: {lecturer_name} (email: lecturer@liveedu.com / pass: lecturer123)")

    # Create student account
    existing_student = await db.users.find_one({"email": "student@liveedu.com"})
    if not existing_student:
        await db.users.insert_one({
            "name": "Alex Student",
            "email": "student@liveedu.com",
            "password": hash_password("student123"),
            "role": "student",
            "xp_points": 120,
            "streak_days": 3,
            "created_at": datetime.utcnow(),
        })
        print("[OK] Created student: Alex Student (email: student@liveedu.com / pass: student123)")
    else:
        print("[OK] Student already exists")

    # Create courses
    courses_created = 0
    for course_data in SAMPLE_COURSES:
        existing = await db.courses.find_one({"title": course_data["title"]})
        if existing:
            print(f"[SKIP] Course already exists: {course_data['title']}")
            continue

        lessons_data = course_data.pop("lessons")
        course_doc = {
            **course_data,
            "lecturer_id": lecturer_id,
            "lecturer_name": lecturer_name,
            "is_published": True,
            "enrollment_count": 0,
            "rating": round(4.3 + (courses_created * 0.1), 1),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        }
        result = await db.courses.insert_one(course_doc)
        course_id = str(result.inserted_id)

        # Create lessons for this course
        lessons_to_insert = []
        for i, lesson in enumerate(lessons_data):
            lessons_to_insert.append({
                **lesson,
                "course_id": course_id,
                "order": i,
                "video_url": None,
                "duration_minutes": 0,
                "resources": [],
                "created_at": datetime.utcnow(),
                "lecturer_id": lecturer_id,
            })
        if lessons_to_insert:
            await db.lessons.insert_many(lessons_to_insert)

        print(f"[OK] Created course: {course_data['title']} ({len(lessons_data)} lessons)")
        courses_created += 1

    print(f"\nSeeding complete! {courses_created} new courses added.")
    print("\nLogin Credentials:")
    print("   Lecturer: lecturer@liveedu.com / lecturer123")
    print("   Student:  student@liveedu.com  / student123")
    client.close()

if __name__ == "__main__":
    asyncio.run(seed())

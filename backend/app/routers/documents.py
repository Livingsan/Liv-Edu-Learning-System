from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from datetime import datetime
from bson import ObjectId
import os, uuid
from app.models.chat import SummarizeRequest, RAGQueryRequest
from app.core.security import get_current_user
from app.core.database import get_db
from app.services.ai_service import ai_service
from app.services.rag_service import rag_service
from app.core.config import settings

router = APIRouter(prefix="/documents", tags=["Documents & RAG"])

def serialize(doc):
    if doc:
        doc["id"] = str(doc["_id"])
        doc.pop("_id", None)
    return doc

@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    current_user=Depends(get_current_user),
    db=Depends(get_db)
):
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".pdf", ".txt", ".md"]:
        raise HTTPException(status_code=400, detail="Only PDF, TXT, and MD files are supported")

    file_id = str(uuid.uuid4())
    filename = f"{file_id}{ext}"
    file_path = os.path.join(settings.UPLOAD_DIR, filename)

    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)

    # Extract text
    extracted_text = ""
    chunks_count = 0
    if ext == ".pdf":
        try:
            extracted_text = rag_service.extract_text_from_pdf(file_path)
        except Exception as e:
            extracted_text = ""
    elif ext in [".txt", ".md"]:
        extracted_text = content.decode("utf-8", errors="ignore")

    # Index for RAG
    if extracted_text:
        chunks_count = await rag_service.index_document(file_id, extracted_text)

    doc = {
        "file_id": file_id,
        "original_name": file.filename,
        "file_path": file_path,
        "file_type": ext.lstrip("."),
        "file_size": len(content),
        "user_id": current_user["id"],
        "extracted_text": extracted_text[:5000],  # store preview
        "full_text_length": len(extracted_text),
        "chunks_count": chunks_count,
        "is_indexed": chunks_count > 0,
        "created_at": datetime.utcnow()
    }
    result = await db.documents.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return {"message": "Document uploaded and indexed", "document": doc}

@router.get("")
async def get_documents(current_user=Depends(get_current_user), db=Depends(get_db)):
    docs = await db.documents.find({"user_id": current_user["id"]}).sort("created_at", -1).to_list(100)
    return [serialize(d) for d in docs]

@router.delete("/{doc_id}")
async def delete_document(doc_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    doc = await db.documents.find_one({"_id": ObjectId(doc_id), "user_id": current_user["id"]})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if os.path.exists(doc.get("file_path", "")):
        os.remove(doc["file_path"])
    await rag_service.delete_document_index(doc["file_id"])
    await db.documents.delete_one({"_id": ObjectId(doc_id)})
    return {"message": "Document deleted"}

@router.post("/rag/query")
async def rag_query(request: RAGQueryRequest, current_user=Depends(get_current_user), db=Depends(get_db)):
    if not request.document_ids:
        docs = await db.documents.find({"user_id": current_user["id"], "is_indexed": True}).to_list(20)
        request.document_ids = [d["file_id"] for d in docs]

    context = await rag_service.query_documents(request.query, request.document_ids, request.top_k)

    if context:
        prompt_messages = [
            {"role": "system", "content": "You are a helpful academic assistant. Answer questions based on the provided document context. If the answer is not in the context, say so clearly."},
            {"role": "user", "content": f"Context from documents:\n{context}\n\nQuestion: {request.query}"}
        ]
    else:
        prompt_messages = [
            {"role": "system", "content": "You are a helpful academic assistant."},
            {"role": "user", "content": request.query}
        ]

    response = await ai_service.chat(prompt_messages)
    return {"answer": response, "context_used": bool(context), "sources_count": len(request.document_ids)}

@router.post("/summarize")
async def summarize_document(request: SummarizeRequest, current_user=Depends(get_current_user), db=Depends(get_db)):
    text = request.text or ""
    if request.document_id and not text:
        doc = await db.documents.find_one({"_id": ObjectId(request.document_id), "user_id": current_user["id"]})
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found")
        # Get full text from file
        file_path = doc.get("file_path", "")
        if file_path and os.path.exists(file_path):
            if doc.get("file_type") == "pdf":
                text = rag_service.extract_text_from_pdf(file_path)
            else:
                with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                    text = f.read()
        else:
            text = doc.get("extracted_text", "")

    if not text:
        raise HTTPException(status_code=400, detail="No text content found to summarize")

    result = await ai_service.summarize_text(text, request.summary_type)
    return result

@router.post("/{doc_id}/quiz")
async def generate_quiz_from_doc(
    doc_id: str,
    num_questions: int = 10,
    difficulty: str = "medium",
    current_user=Depends(get_current_user),
    db=Depends(get_db)
):
    doc = await db.documents.find_one({"_id": ObjectId(doc_id), "user_id": current_user["id"]})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    file_path = doc.get("file_path", "")
    if file_path and os.path.exists(file_path) and doc.get("file_type") == "pdf":
        text = rag_service.extract_text_from_pdf(file_path)
    else:
        text = doc.get("extracted_text", "")

    if not text:
        raise HTTPException(status_code=400, detail="No text content found")

    questions = await ai_service.generate_quiz(text, num_questions, difficulty)
    if not questions:
        raise HTTPException(status_code=500, detail="Quiz generation failed")

    quiz_doc = {
        "user_id": current_user["id"],
        "document_id": doc_id,
        "document_name": doc.get("original_name"),
        "questions": questions,
        "num_questions": len(questions),
        "difficulty": difficulty,
        "created_at": datetime.utcnow(),
        "is_completed": False
    }
    result = await db.quizzes.insert_one(quiz_doc)
    quiz_doc["id"] = str(result.inserted_id)
    quiz_doc.pop("_id", None)
    return quiz_doc

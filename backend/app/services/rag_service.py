import os
import fitz  # PyMuPDF
from typing import List, Optional
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
from app.core.config import settings

class RAGService:
    def __init__(self):
        self.embeddings = None
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            length_function=len
        )
        self._init_embeddings()

    def _init_embeddings(self):
        try:
            self.embeddings = HuggingFaceEmbeddings(
                model_name="all-MiniLM-L6-v2",
                model_kwargs={"device": "cpu"}
            )
        except Exception as e:
            print(f"⚠️ Embeddings init warning: {e}")
            self.embeddings = None

    def extract_text_from_pdf(self, file_path: str) -> str:
        try:
            doc = fitz.open(file_path)
            text = ""
            for page in doc:
                text += page.get_text()
            doc.close()
            return text.strip()
        except Exception as e:
            raise Exception(f"PDF extraction failed: {str(e)}")

    def chunk_text(self, text: str) -> List[str]:
        return self.text_splitter.split_text(text)

    def create_collection_name(self, document_id: str) -> str:
        return f"doc_{document_id.replace('-', '_')}"

    async def index_document(self, document_id: str, text: str) -> int:
        if not self.embeddings:
            return 0
        chunks = self.chunk_text(text)
        if not chunks:
            return 0
        collection_name = self.create_collection_name(document_id)
        persist_dir = os.path.join(settings.CHROMA_PERSIST_DIR, collection_name)
        os.makedirs(persist_dir, exist_ok=True)
        metadatas = [{"document_id": document_id, "chunk_index": i} for i in range(len(chunks))]
        vectorstore = Chroma.from_texts(
            texts=chunks,
            embedding=self.embeddings,
            metadatas=metadatas,
            persist_directory=persist_dir,
            collection_name=collection_name
        )
        vectorstore.persist()
        return len(chunks)

    async def query_documents(self, query: str, document_ids: List[str], top_k: int = 5) -> str:
        if not self.embeddings or not document_ids:
            return ""
        all_results = []
        for doc_id in document_ids:
            try:
                collection_name = self.create_collection_name(doc_id)
                persist_dir = os.path.join(settings.CHROMA_PERSIST_DIR, collection_name)
                if not os.path.exists(persist_dir):
                    continue
                vectorstore = Chroma(
                    persist_directory=persist_dir,
                    embedding_function=self.embeddings,
                    collection_name=collection_name
                )
                results = vectorstore.similarity_search(query, k=top_k)
                all_results.extend([r.page_content for r in results])
            except Exception as e:
                print(f"Query error for doc {doc_id}: {e}")
        if all_results:
            return "\n\n---\n\n".join(all_results[:top_k])
        return ""

    async def delete_document_index(self, document_id: str):
        import shutil
        collection_name = self.create_collection_name(document_id)
        persist_dir = os.path.join(settings.CHROMA_PERSIST_DIR, collection_name)
        if os.path.exists(persist_dir):
            shutil.rmtree(persist_dir)

rag_service = RAGService()

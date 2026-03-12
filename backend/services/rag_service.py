import os
import chromadb
from services.gemini_service import get_query_embedding, chat, chat_stream

CHROMA_PATH = os.path.join(os.path.dirname(__file__), "..", "chroma_db")
chroma_client = chromadb.PersistentClient(path=CHROMA_PATH)
collection = chroma_client.get_or_create_collection(
    name="legal_docs",
    metadata={"hnsw:space": "cosine"},
)


def search(query, top_k=5):
    query_embedding = get_query_embedding(query)
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
    )
    chunks = []
    for i in range(len(results["ids"][0])):
        chunks.append({
            "id": results["ids"][0][i],
            "title": results["metadatas"][0][i].get("title", ""),
            "section": results["metadatas"][0][i].get("section", ""),
            "act": results["metadatas"][0][i].get("act", ""),
            "content": results["documents"][0][i],
        })
    return chunks


def build_rag_prompt(query, chunks, history=None, document_context="", document_summary=""):
    context = "\n\n".join(
        f"[{c['title']}] ({c['act']}, Section {c['section']})\n{c['content']}"
        for c in chunks
    )

    history_text = ""
    if history:
        history_text = "Previous conversation:\n"
        for msg in history:
            role = "User" if msg["role"] == "user" else "Assistant"
            history_text += f"{role}: {msg['content']}\n"
        history_text += "\n"

    doc_text = ""
    if document_context:
        doc_text = (
            "IMPORTANT — The user has uploaded a legal document. Base your answers on this document.\n"
            f"Document summary: {document_summary}\n\n"
            f"Document text:\n{document_context[:6000]}\n\n"
        )

    prompt = (
        "You are an Indian legal advisor. You provide accurate, helpful legal guidance "
        "based on Indian law. Always cite relevant sections and acts. Keep language simple "
        "and accessible to non-lawyers.\n\n"
        f"{doc_text}"
        f"Legal references:\n{context}\n\n"
        f"{history_text}"
        f"User question: {query}\n\n"
        "Provide a clear, well-structured answer. Cite relevant IPC/CPC/Act sections. "
        "If the question is outside your legal knowledge, say so honestly."
    )
    return prompt


def answer(query, history=None, document_context="", document_summary=""):
    chunks = search(query)
    prompt = build_rag_prompt(query, chunks, history, document_context, document_summary)
    reply = chat(prompt)
    sources = [
        {"title": c["title"], "section": c["section"], "act": c["act"]}
        for c in chunks
    ]
    return reply, sources


def answer_stream(query, history=None, document_context="", document_summary=""):
    chunks = search(query)
    prompt = build_rag_prompt(query, chunks, history, document_context, document_summary)
    sources = [
        {"title": c["title"], "section": c["section"], "act": c["act"]}
        for c in chunks
    ]
    return chat_stream(prompt), sources

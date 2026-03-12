import time

from services.rag_service import search, build_rag_prompt
from services.gemini_service import chat

# 10 curated queries spanning all 6 legal domains in legal_docs.json
RAG_TEST_QUERIES = [
    {
        "id": "q1",
        "query": "What are the bail provisions under CrPC for a person arrested in a non-bailable offence in India?",
        "domain": "criminal",
        "expected_topics": ["bail", "crpc", "non-bailable", "session court"],
    },
    {
        "id": "q2",
        "query": "What are the grounds for divorce under the Hindu Marriage Act and how long does mutual consent divorce take?",
        "domain": "family",
        "expected_topics": ["divorce", "hindu marriage act", "mutual consent", "grounds"],
    },
    {
        "id": "q3",
        "query": "My landlord is threatening eviction without notice. What are my rights as a tenant under Indian law?",
        "domain": "property",
        "expected_topics": ["tenant", "eviction", "notice", "property"],
    },
    {
        "id": "q4",
        "query": "What is IPC Section 302 and what evidence is needed to prove murder beyond reasonable doubt?",
        "domain": "criminal",
        "expected_topics": ["ipc", "302", "murder", "evidence", "proof"],
    },
    {
        "id": "q5",
        "query": "How do I file a consumer complaint in the Consumer Forum for a defective product worth Rs 3 lakhs?",
        "domain": "consumer",
        "expected_topics": ["consumer forum", "complaint", "defective", "district forum"],
    },
    {
        "id": "q6",
        "query": "What is IPC Section 498A and what is the procedure for a wife to file a complaint against her husband for cruelty?",
        "domain": "family",
        "expected_topics": ["498a", "cruelty", "wife", "complaint", "ipc"],
    },
    {
        "id": "q7",
        "query": "How is immovable property registered in India and what is the stamp duty process for a sale deed?",
        "domain": "property",
        "expected_topics": ["property registration", "stamp duty", "sale deed", "transfer"],
    },
    {
        "id": "q8",
        "query": "What are the rights of an employee facing sexual harassment at the workplace under the POSH Act?",
        "domain": "labor",
        "expected_topics": ["posh", "sexual harassment", "workplace", "internal committee"],
    },
    {
        "id": "q9",
        "query": "How do I file a cheque bounce case under Section 138 of the Negotiable Instruments Act in India?",
        "domain": "civil",
        "expected_topics": ["cheque bounce", "negotiable instruments", "138", "demand notice"],
    },
    {
        "id": "q10",
        "query": "What is the process for claiming motor accident compensation in India under the Motor Vehicles Act?",
        "domain": "civil",
        "expected_topics": ["motor accident", "compensation", "tribunal", "mact"],
    },
]

LLM_ONLY_SYSTEM = (
    "You are an Indian legal advisor. Answer the following question based only on your "
    "general training knowledge about Indian law. Do not fabricate specific act sections "
    "you are not certain about. Be honest about uncertainty.\n\n"
    "Question: {query}\n\n"
    "Provide a concise answer in 3-5 sentences."
)


def run_llm_only(query: str) -> str:
    """Get LLM response with NO retrieved context."""
    prompt = LLM_ONLY_SYSTEM.format(query=query)
    try:
        return chat(prompt)
    except Exception as e:
        return f"[LLM Error: {str(e)}]"


def run_rag_llm(query: str):
    """Get RAG+LLM response with top-5 retrieved documents."""
    try:
        chunks = search(query, top_k=5)
        prompt = build_rag_prompt(query, chunks, history=[])
        response = chat(prompt)
        return response, chunks
    except Exception as e:
        return f"[RAG Error: {str(e)}]", []


def _compute_retrieval_relevance(chunks, expected_topics):
    """Score how many expected topics appear in retrieved content."""
    if not chunks:
        return 0.0
    combined_text = " ".join(
        (c.get("title", "") + " " + c.get("content", "") + " " + c.get("act", "")).lower()
        for c in chunks
    )
    hits = sum(1 for topic in expected_topics if topic.lower() in combined_text)
    return round(hits / len(expected_topics), 3) if expected_topics else 0.0


def _assign_quality_label(retrieval_score, llm_len, rag_len):
    """Assign a label based on retrieval quality and response completeness."""
    if retrieval_score >= 0.5 and rag_len > llm_len + 50:
        return "RAG Superior"
    elif retrieval_score >= 0.25:
        return "Comparable"
    else:
        return "LLM Sufficient"


def evaluate_all_queries():
    """Run all 10 test queries through both LLM-only and RAG+LLM pipelines."""
    results = []

    for i, item in enumerate(RAG_TEST_QUERIES):
        print(f"[RAG-EVAL] Query {i+1}/10: {item['id']} ({item['domain']})")

        llm_answer = run_llm_only(item["query"])
        time.sleep(2)  # respect Groq rate limits

        rag_answer, chunks = run_rag_llm(item["query"])
        time.sleep(2)

        retrieval_score = _compute_retrieval_relevance(chunks, item["expected_topics"])
        quality_label = _assign_quality_label(
            retrieval_score, len(llm_answer), len(rag_answer)
        )

        retrieved_docs = [
            {
                "title": c.get("title", ""),
                "section": c.get("section", ""),
                "act": c.get("act", ""),
                "id": c.get("id", ""),
            }
            for c in chunks
        ]

        results.append({
            "id": item["id"],
            "query": item["query"],
            "domain": item["domain"],
            "expected_topics": item["expected_topics"],
            "llm_only_answer": llm_answer,
            "llm_only_preview": llm_answer[:250] + ("..." if len(llm_answer) > 250 else ""),
            "rag_answer": rag_answer,
            "rag_preview": rag_answer[:250] + ("..." if len(rag_answer) > 250 else ""),
            "retrieved_docs": retrieved_docs,
            "retrieval_relevance_score": retrieval_score,
            "quality_label": quality_label,
            "rag_response_length": len(rag_answer),
            "llm_response_length": len(llm_answer),
        })

        print(f"[RAG-EVAL]   Score={retrieval_score:.2f} Label={quality_label}")

    return results

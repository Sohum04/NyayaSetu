import os
import time
from groq import Groq
from sentence_transformers import SentenceTransformer

groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# Local embedding model — no API key needed
_embed_model = None

def _get_embed_model():
    global _embed_model
    if _embed_model is None:
        _embed_model = SentenceTransformer("all-MiniLM-L6-v2")
    return _embed_model


def _retry(fn, retries=3, delay=2):
    for i in range(retries):
        try:
            return fn()
        except Exception as e:
            if i == retries - 1:
                raise e
            time.sleep(delay * (i + 1))


def get_embedding(text):
    model = _get_embed_model()
    return model.encode(text).tolist()


def get_query_embedding(text):
    return get_embedding(text)


MODEL = "llama-3.3-70b-versatile"


def chat(prompt):
    response = _retry(lambda: groq_client.chat.completions.create(
        model=MODEL,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.3,
        max_tokens=4096,
    ))
    return response.choices[0].message.content


def chat_stream(prompt):
    stream = groq_client.chat.completions.create(
        model=MODEL,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.3,
        max_tokens=4096,
        stream=True,
    )
    for chunk in stream:
        delta = chunk.choices[0].delta
        if delta.content:
            yield delta.content


def explain_prediction(prediction, factors):
    factors_str = ", ".join(
        f"{f['feature']}: {f['importance']:.3f}" for f in factors
    )
    prompt = (
        f"Explain this legal prediction in simple terms: prediction={prediction}, "
        f"top factors={factors_str}. Write 2-3 sentences a non-lawyer would understand."
    )
    return chat(prompt)


def analyze_document(text, query=None):
    """Analyze an uploaded legal document."""
    prompt = f"""You are an expert Indian legal analyst. Analyze the following legal document thoroughly.

DOCUMENT:
{text[:8000]}

{"SPECIFIC QUESTION: " + query if query else ""}

Provide a comprehensive analysis in this EXACT JSON format (no markdown, no code fences):
{{
  "summary": "2-3 sentence summary of the document",
  "document_type": "type of legal document (FIR, complaint, agreement, judgment, notice, etc.)",
  "key_parties": ["list of parties involved"],
  "legal_sections": ["list of relevant IPC/CPC/Act sections mentioned or applicable"],
  "key_issues": ["list of main legal issues identified"],
  "strengths": ["list of strong points in the case"],
  "weaknesses": ["list of weak points or risks"],
  "recommended_actions": ["what steps should be taken next"],
  "risk_level": "low" or "medium" or "high",
  "estimated_outcome": "favourable" or "unfavourable" or "unclear",
  "detailed_analysis": "3-5 paragraph detailed legal analysis"
}}"""
    response = chat(prompt)
    return response

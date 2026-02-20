"""
Seed script: populates ChromaDB with legal docs, seeds Supabase lawyers table,
and trains the prediction model.

Run: python seed.py
"""
import os
import json
import sys

from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

import chromadb
from supabase import create_client

from services.gemini_service import get_embedding
from services.prediction_service import load_model

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")


def seed_chromadb():
    print("[1/3] Seeding ChromaDB with legal documents...")
    chroma_path = os.path.join(os.path.dirname(__file__), "chroma_db")
    client = chromadb.PersistentClient(path=chroma_path)

    # Delete existing collection to re-seed cleanly
    try:
        client.delete_collection("legal_docs")
    except Exception:
        pass

    collection = client.get_or_create_collection(
        name="legal_docs",
        metadata={"hnsw:space": "cosine"},
    )

    with open(os.path.join(DATA_DIR, "legal_docs.json")) as f:
        docs = json.load(f)

    ids = []
    documents = []
    embeddings = []
    metadatas = []

    for i, doc in enumerate(docs):
        print(f"  Embedding {i+1}/{len(docs)}: {doc['title']}")
        embedding = get_embedding(doc["content"])
        ids.append(doc["id"])
        documents.append(doc["content"])
        embeddings.append(embedding)
        metadatas.append({
            "title": doc["title"],
            "section": doc["section"],
            "act": doc["act"],
            "category": doc["category"],
        })

    collection.add(
        ids=ids,
        documents=documents,
        embeddings=embeddings,
        metadatas=metadatas,
    )
    print(f"  Added {len(docs)} documents to ChromaDB.\n")


def seed_supabase():
    print("[2/3] Seeding Supabase lawyers table...")
    if not SUPABASE_URL or not SUPABASE_KEY:
        print("  Skipping — SUPABASE_URL or SUPABASE_KEY not set.\n")
        return

    supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

    with open(os.path.join(DATA_DIR, "lawyers.json")) as f:
        lawyers = json.load(f)

    # Clear existing lawyers
    try:
        supabase.table("lawyers").delete().neq("id", "00000000-0000-0000-0000-000000000000").execute()
    except Exception:
        pass

    for lawyer in lawyers:
        supabase.table("lawyers").insert(lawyer).execute()

    print(f"  Inserted {len(lawyers)} lawyers.\n")

    # Seed courts
    print("  Seeding courts table...")
    courts = [
        {"name": "Pune District Court", "type": "District Court", "jurisdiction": "Pune", "address": "Shivajinagar, Pune 411005", "case_types": ["civil", "criminal", "consumer"]},
        {"name": "Bombay High Court — Pune Bench", "type": "High Court", "jurisdiction": "Maharashtra", "address": "M.G. Road, Pune 411001", "case_types": ["civil", "criminal", "constitutional"]},
        {"name": "Family Court Pune", "type": "Family Court", "jurisdiction": "Pune", "address": "Shivajinagar, Pune 411005", "case_types": ["family"]},
        {"name": "Sessions Court Pune", "type": "Sessions Court", "jurisdiction": "Pune", "address": "Shivajinagar, Pune 411005", "case_types": ["criminal"]},
        {"name": "Consumer Disputes Redressal Forum Pune", "type": "Consumer Forum", "jurisdiction": "Pune", "address": "Shivajinagar, Pune 411005", "case_types": ["consumer"]},
        {"name": "Bombay High Court", "type": "High Court", "jurisdiction": "Maharashtra", "address": "Fort, Mumbai 400032", "case_types": ["civil", "criminal", "constitutional"]},
        {"name": "Delhi High Court", "type": "High Court", "jurisdiction": "Delhi", "address": "Shershah Road, New Delhi 110003", "case_types": ["civil", "criminal", "constitutional"]},
        {"name": "Supreme Court of India", "type": "Supreme Court", "jurisdiction": "India", "address": "Tilak Marg, New Delhi 110001", "case_types": ["civil", "criminal", "constitutional"]},
    ]

    try:
        supabase.table("courts").delete().neq("id", "00000000-0000-0000-0000-000000000000").execute()
    except Exception:
        pass

    for court in courts:
        supabase.table("courts").insert(court).execute()

    print(f"  Inserted {len(courts)} courts.\n")


def train_prediction_model():
    print("[3/3] Loading prediction model...")
    load_model()
    print("  Model loaded successfully.\n")


def create_supabase_tables_sql():
    """Print the SQL to create tables in Supabase dashboard."""
    sql = """
-- Run this SQL in Supabase SQL Editor (Dashboard > SQL Editor > New Query)

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    sources JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Predictions table
CREATE TABLE IF NOT EXISTS predictions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id TEXT NOT NULL,
    case_type TEXT NOT NULL,
    description TEXT NOT NULL,
    prediction TEXT NOT NULL CHECK (prediction IN ('favourable', 'unfavourable', 'unclear')),
    confidence FLOAT NOT NULL,
    shap_data JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Lawyers table
CREATE TABLE IF NOT EXISTS lawyers (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    specialization TEXT NOT NULL,
    experience_years INT NOT NULL,
    win_rate FLOAT NOT NULL,
    jurisdiction TEXT,
    location TEXT,
    contact TEXT
);

-- Courts table
CREATE TABLE IF NOT EXISTS courts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    jurisdiction TEXT,
    address TEXT,
    case_types TEXT[]
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id);
CREATE INDEX IF NOT EXISTS idx_predictions_session ON predictions(session_id);
CREATE INDEX IF NOT EXISTS idx_lawyers_specialization ON lawyers(specialization);
CREATE INDEX IF NOT EXISTS idx_lawyers_location ON lawyers(location);

-- Enable Row Level Security (allow all for demo)
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE lawyers ENABLE ROW LEVEL SECURITY;
ALTER TABLE courts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all on messages" ON messages FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on predictions" ON predictions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on lawyers" ON lawyers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on courts" ON courts FOR ALL USING (true) WITH CHECK (true);
"""
    return sql


if __name__ == "__main__":
    if "--sql" in sys.argv:
        print(create_supabase_tables_sql())
        sys.exit(0)

    print("=" * 50)
    print("LegalMind — Seed Script")
    print("=" * 50 + "\n")

    seed_chromadb()
    seed_supabase()
    train_prediction_model()

    print("=" * 50)
    print("Done! All data seeded successfully.")
    print("=" * 50)

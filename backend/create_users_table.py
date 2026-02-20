"""Create the users table in Supabase via the SQL API."""
import os
import requests
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

SQL = """
CREATE TABLE IF NOT EXISTS users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    password_hash TEXT,
    plan TEXT DEFAULT 'Free',
    status TEXT DEFAULT 'active',
    referral_code TEXT UNIQUE,
    referred_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON users(referral_code);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'users' AND policyname = 'Allow all on users'
    ) THEN
        CREATE POLICY "Allow all on users" ON users FOR ALL USING (true) WITH CHECK (true);
    END IF;
END
$$;
"""

if not SUPABASE_URL or not SUPABASE_KEY:
    print("ERROR: SUPABASE_URL and SUPABASE_KEY must be set in .env")
    exit(1)

# Supabase exposes a /sql endpoint for the service_role key,
# but for anon key we try the /rest/v1/rpc route or pg-meta
# The most reliable way with just the anon key is to use pg-meta API

# Try approach 1: Direct SQL via pg-meta (management API)
headers = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
}

# Approach: Use the query endpoint
resp = requests.post(
    f"{SUPABASE_URL}/rest/v1/rpc",
    headers=headers,
    json={"query": SQL},
)
print(f"RPC attempt: {resp.status_code}")

if resp.status_code != 200:
    print("RPC failed. The 'users' table must be created via the Supabase Dashboard SQL Editor.")
    print("\nPlease run this SQL in your Supabase Dashboard (https://supabase.com/dashboard) → SQL Editor:\n")
    print(SQL)
    print("\nAlternatively, copy from runnin.sql in the project root.")

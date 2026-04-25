import os, math, urllib.parse, hashlib, secrets, time as _time
from functools import wraps
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

import json
from flask import Flask, request, jsonify, Response
from flask_cors import CORS
from supabase import create_client

from services.rag_service import answer, answer_stream
from services.prediction_service import predict, predict_from_file, load_model, get_metrics
from services.document_service import extract_text, allowed_file, MAX_FILE_SIZE
from services.gemini_service import analyze_document
from services.news_service import get_legal_news

app = Flask(__name__)

# CORS: allow configurable origins via env, fallback to localhost dev ports.
# In production set CORS_ORIGINS="https://your-app.vercel.app" (comma separated
# for multiple). Use "*" only for quick demos.
_cors_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173",
)
_origins = [o.strip() for o in _cors_origins.split(",") if o.strip()]
if _origins == ["*"]:
    CORS(app)
else:
    # also allow any *.vercel.app preview by default in addition to explicit list
    CORS(app, origins=_origins + [r"https://.*\.vercel\.app"], supports_credentials=False)
app.config["MAX_CONTENT_LENGTH"] = MAX_FILE_SIZE

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

supabase = None
if SUPABASE_URL and SUPABASE_KEY:
    try:
        supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
        print("[STARTUP] Supabase connected")
    except Exception as e:
        print(f"[STARTUP WARNING] Supabase init failed: {e}")
else:
    print("[STARTUP WARNING] SUPABASE_URL/KEY not set — chat history disabled")


def get_history(session_id, limit=10):
    if not supabase:
        return []
    try:
        result = (
            supabase.table("messages")
            .select("role, content")
            .eq("session_id", session_id)
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )
        return list(reversed(result.data))
    except Exception:
        return []


def save_message(session_id, role, content, sources=None):
    if not supabase:
        return
    try:
        supabase.table("messages").insert({
            "session_id": session_id,
            "role": role,
            "content": content,
            "sources": sources,
        }).execute()
    except Exception:
        pass


# ─── Chat (streaming) ───────────────────────────────────
@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.get_json()
    message = data.get("message", "").strip()
    session_id = data.get("session_id", "anonymous")
    document_context = data.get("document_context", "").strip() if data.get("document_context") else ""
    document_summary = data.get("document_summary", "").strip() if data.get("document_summary") else ""

    if not message:
        return jsonify({"error": "Message is required"}), 400

    # Save user message
    save_message(session_id, "user", message)

    # Get conversation history
    history = get_history(session_id)

    def generate():
        full_reply = ""
        sources = []
        try:
            stream, sources = answer_stream(message, history, document_context=document_context, document_summary=document_summary)

            # Send sources first
            yield f"data: {json.dumps({'type': 'sources', 'sources': sources})}\n\n"

            for chunk in stream:
                full_reply += chunk
                yield f"data: {json.dumps({'type': 'chunk', 'content': chunk})}\n\n"

            yield f"data: {json.dumps({'type': 'done'})}\n\n"

        except Exception as e:
            error_msg = str(e)
            print(f"[CHAT ERROR] {type(e).__name__}: {error_msg}")
            if "RESOURCE_EXHAUSTED" in error_msg or "quota" in error_msg.lower():
                full_reply = "The AI service is temporarily rate-limited. Please wait a minute and try again."
            else:
                full_reply = f"Sorry, I encountered an error: {error_msg}"
            yield f"data: {json.dumps({'type': 'chunk', 'content': full_reply})}\n\n"
            yield f"data: {json.dumps({'type': 'done'})}\n\n"

        # Save full response after streaming
        save_message(session_id, "assistant", full_reply, sources)

    return Response(generate(), mimetype="text/event-stream")


# ─── Predict ────────────────────────────────────────────
@app.route("/api/predict", methods=["POST"])
def predict_case():
    data = request.get_json()
    case_type = data.get("case_type", "")
    description = data.get("description", "")
    court_level = data.get("court_level", "District Court")
    opposing_party = data.get("opposing_party", "Individual")
    session_id = data.get("session_id", "anonymous")

    if not description:
        return jsonify({"error": "Description is required"}), 400

    try:
        result = predict(case_type, description, court_level, opposing_party)
    except Exception as e:
        print(f"[PREDICT ERROR] {type(e).__name__}: {e}")
        return jsonify({"error": f"Prediction failed: {e}"}), 500

    # Save to Supabase
    if supabase:
        try:
            supabase.table("predictions").insert({
                "session_id": session_id,
                "case_type": case_type,
                "description": description,
                "prediction": result["prediction"],
                "confidence": result["confidence"],
                "shap_data": result["factors"],
            }).execute()
        except Exception:
            pass

    return jsonify(result)


# ─── Predict from File Upload ────────────────────────────
@app.route("/api/predict/upload", methods=["POST"])
def predict_from_upload():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]
    if not file.filename:
        return jsonify({"error": "No file selected"}), 400

    if not allowed_file(file.filename):
        return jsonify({"error": "Unsupported file type. Use PDF, DOCX, or TXT."}), 400

    try:
        text = extract_text(file)
        if not text or len(text.strip()) < 50:
            return jsonify({"error": "Could not extract meaningful text from the file."}), 400

        result = predict_from_file(text, filename=file.filename)
        return jsonify(result)
    except Exception as e:
        print(f"[PREDICT UPLOAD ERROR] {type(e).__name__}: {e}")
        return jsonify({"error": f"Prediction failed: {str(e)}"}), 500


# ─── Lawyers ────────────────────────────────────────────
@app.route("/api/lawyers", methods=["GET"])
def get_lawyers():
    case_type = request.args.get("case_type", "").lower()
    location = request.args.get("location", "").lower()

    if not supabase:
        return jsonify({"lawyers": [], "error": "Database not configured"})

    try:
        query = supabase.table("lawyers").select("*")
        if case_type:
            query = query.eq("specialization", case_type)
        if location:
            query = query.ilike("location", f"%{location}%")

        result = query.order("win_rate", desc=True).limit(10).execute()
        return jsonify({"lawyers": result.data})
    except Exception as e:
        return jsonify({"lawyers": [], "error": str(e)})


# ─── Court Guidance ─────────────────────────────────────
COURT_RULES = {
    "civil": [
        {"max_amount": 2000000, "court": "District Court", "type": "District Court"},
        {"max_amount": 20000000, "court": "High Court", "type": "High Court"},
        {"max_amount": float("inf"), "court": "Supreme Court of India", "type": "Supreme Court"},
    ],
    "criminal": [
        {"severity": "minor", "court": "District Court", "type": "District Court"},
        {"severity": "serious", "court": "Sessions Court", "type": "Sessions Court"},
    ],
    "family": [
        {"court": "Family Court", "type": "Family Court"},
    ],
    "consumer": [
        {"max_amount": 10000000, "court": "District Consumer Disputes Redressal Forum", "type": "Consumer Forum"},
        {"max_amount": 100000000, "court": "State Consumer Disputes Redressal Commission", "type": "State Commission"},
        {"max_amount": float("inf"), "court": "National Consumer Disputes Redressal Commission", "type": "National Commission"},
    ],
    "property": [
        {"court": "District Court", "type": "District Court"},
    ],
}

COURT_ADDRESSES = {
    "District Court": "Shivajinagar, Pune 411005",
    "High Court": "M.G. Road, Pune 411001 (Pune Bench) / Fort, Mumbai 400032",
    "Supreme Court": "Tilak Marg, New Delhi 110001",
    "Sessions Court": "Shivajinagar, Pune 411005",
    "Family Court": "Shivajinagar, Pune 411005",
    "Consumer Forum": "Shivajinagar, Pune 411005",
    "State Commission": "Fort, Mumbai 400032",
    "National Commission": "Janpath, New Delhi 110001",
}

COURT_COORDS = {
    "District Court": {"lat": 18.5308, "lng": 73.8475},
    "High Court": {"lat": 18.9322, "lng": 72.8312},
    "Supreme Court": {"lat": 28.6225, "lng": 77.2400},
    "Sessions Court": {"lat": 18.5315, "lng": 73.8470},
    "Family Court": {"lat": 18.5285, "lng": 73.8490},
    "Consumer Forum": {"lat": 18.5295, "lng": 73.8465},
    "State Commission": {"lat": 18.9318, "lng": 72.8352},
    "National Commission": {"lat": 28.6260, "lng": 77.2190},
}

NEARBY_COURTS = {
    "pune": [
        {"name": "Pune District & Sessions Court", "type": "District Court", "address": "Shivajinagar, Pune 411005", "lat": 18.5308, "lng": 73.8475},
        {"name": "Pune Family Court", "type": "Family Court", "address": "Shivajinagar, Pune 411005", "lat": 18.5285, "lng": 73.8490},
        {"name": "Consumer Forum, Pune", "type": "Consumer Forum", "address": "Shivajinagar, Pune 411005", "lat": 18.5295, "lng": 73.8465},
        {"name": "Pune Cantonment Court", "type": "Civil Court", "address": "Pune Cantonment, Pune 411001", "lat": 18.5130, "lng": 73.8900},
        {"name": "Haveli Taluka Court", "type": "Taluka Court", "address": "Haveli, Pune 411028", "lat": 18.5400, "lng": 73.8800},
    ],
    "mumbai": [
        {"name": "Bombay High Court", "type": "High Court", "address": "Fort, Mumbai 400032", "lat": 18.9322, "lng": 72.8312},
        {"name": "City Civil & Sessions Court", "type": "Sessions Court", "address": "Kala Ghoda, Mumbai 400032", "lat": 18.9282, "lng": 72.8321},
        {"name": "Mumbai Family Court (Bandra)", "type": "Family Court", "address": "Bandra, Mumbai 400050", "lat": 19.0590, "lng": 72.8360},
        {"name": "DCDRF Mumbai Suburban", "type": "Consumer Forum", "address": "Andheri East, Mumbai 400069", "lat": 19.1136, "lng": 72.8697},
    ],
    "delhi": [
        {"name": "Supreme Court of India", "type": "Supreme Court", "address": "Tilak Marg, New Delhi 110001", "lat": 28.6225, "lng": 77.2400},
        {"name": "Delhi High Court", "type": "High Court", "address": "Sher Shah Road, New Delhi 110003", "lat": 28.6285, "lng": 77.2410},
        {"name": "Patiala House Court", "type": "District Court", "address": "India Gate, New Delhi 110001", "lat": 28.6155, "lng": 77.2375},
        {"name": "Saket District Court", "type": "District Court", "address": "Saket, New Delhi 110017", "lat": 28.5225, "lng": 77.2069},
        {"name": "NCDRC", "type": "National Commission", "address": "Janpath, New Delhi 110001", "lat": 28.6260, "lng": 77.2190},
    ],
    "bangalore": [
        {"name": "Karnataka High Court", "type": "High Court", "address": "Ambedkar Veedhi, Bangalore 560001", "lat": 12.9780, "lng": 77.5920},
        {"name": "City Civil Court", "type": "District Court", "address": "Mayo Hall, Bangalore 560001", "lat": 12.9730, "lng": 77.5990},
        {"name": "DCDRF Bangalore Urban", "type": "Consumer Forum", "address": "Cauvery Bhavan, Bangalore 560009", "lat": 12.9780, "lng": 77.5725},
    ],
    "hyderabad": [
        {"name": "Telangana High Court", "type": "High Court", "address": "Naya Pul, Hyderabad 500002", "lat": 17.3680, "lng": 78.4747},
        {"name": "City Civil Court", "type": "District Court", "address": "Public Gardens, Hyderabad 500004", "lat": 17.3935, "lng": 78.4744},
        {"name": "Family Court Hyderabad", "type": "Family Court", "address": "Saifabad, Hyderabad 500004", "lat": 17.4032, "lng": 78.4660},
    ],
    "chennai": [
        {"name": "Madras High Court", "type": "High Court", "address": "Parry's Corner, Chennai 600104", "lat": 13.0879, "lng": 80.2898},
        {"name": "City Civil Court", "type": "District Court", "address": "High Court Campus, Chennai 600104", "lat": 13.0866, "lng": 80.2890},
        {"name": "Family Court Chennai", "type": "Family Court", "address": "Pudupet, Chennai 600002", "lat": 13.0688, "lng": 80.2632},
    ],
    "kolkata": [
        {"name": "Calcutta High Court", "type": "High Court", "address": "Esplanade Row West, Kolkata 700001", "lat": 22.5683, "lng": 88.3450},
        {"name": "City Civil Court", "type": "District Court", "address": "Bankshall Court, Kolkata 700001", "lat": 22.5704, "lng": 88.3478},
        {"name": "Alipore Judges Court", "type": "Sessions Court", "address": "Alipore, Kolkata 700027", "lat": 22.5314, "lng": 88.3360},
    ],
    "ahmedabad": [
        {"name": "Gujarat High Court", "type": "High Court", "address": "Sola, Ahmedabad 380060", "lat": 23.0875, "lng": 72.5410},
        {"name": "City Civil & Sessions Court", "type": "Sessions Court", "address": "Bhadra, Ahmedabad 380001", "lat": 23.0250, "lng": 72.5870},
        {"name": "Family Court Ahmedabad", "type": "Family Court", "address": "Mirzapur, Ahmedabad 380001", "lat": 23.0287, "lng": 72.5870},
    ],
    "jaipur": [
        {"name": "Rajasthan High Court (Jaipur Bench)", "type": "High Court", "address": "Janpath, Jaipur 302005", "lat": 26.9038, "lng": 75.8000},
        {"name": "District & Sessions Court Jaipur", "type": "District Court", "address": "Janpath, Jaipur 302005", "lat": 26.9100, "lng": 75.8019},
        {"name": "Family Court Jaipur", "type": "Family Court", "address": "Janpath, Jaipur 302005", "lat": 26.9095, "lng": 75.8030},
    ],
    "lucknow": [
        {"name": "Allahabad High Court (Lucknow Bench)", "type": "High Court", "address": "Hazratganj, Lucknow 226001", "lat": 26.8500, "lng": 80.9462},
        {"name": "District Court Lucknow", "type": "District Court", "address": "Kachehri Road, Lucknow 226001", "lat": 26.8487, "lng": 80.9425},
        {"name": "Family Court Lucknow", "type": "Family Court", "address": "Kaiserbagh, Lucknow 226001", "lat": 26.8540, "lng": 80.9335},
    ],
    "chandigarh": [
        {"name": "Punjab & Haryana High Court", "type": "High Court", "address": "Sector 1, Chandigarh 160001", "lat": 30.7495, "lng": 76.7920},
        {"name": "District Court Chandigarh", "type": "District Court", "address": "Sector 17, Chandigarh 160017", "lat": 30.7400, "lng": 76.7820},
    ],
    "nagpur": [
        {"name": "Bombay High Court (Nagpur Bench)", "type": "High Court", "address": "Civil Lines, Nagpur 440001", "lat": 21.1490, "lng": 79.0827},
        {"name": "District Court Nagpur", "type": "District Court", "address": "Civil Lines, Nagpur 440001", "lat": 21.1500, "lng": 79.0838},
    ],
    "bhopal": [
        {"name": "Madhya Pradesh High Court (Bhopal)", "type": "High Court", "address": "South Civil Lines, Jabalpur (Principal seat)", "lat": 23.2599, "lng": 77.4126},
        {"name": "District Court Bhopal", "type": "District Court", "address": "Jail Road, Bhopal 462001", "lat": 23.2625, "lng": 77.4040},
    ],
    "indore": [
        {"name": "M.P. High Court (Indore Bench)", "type": "High Court", "address": "M.G. Road, Indore 452001", "lat": 22.7196, "lng": 75.8577},
        {"name": "District Court Indore", "type": "District Court", "address": "M.G. Road, Indore 452001", "lat": 22.7180, "lng": 75.8572},
    ],
    "surat": [
        {"name": "District & Sessions Court Surat", "type": "District Court", "address": "Nanpura, Surat 395001", "lat": 21.1900, "lng": 72.8200},
        {"name": "Family Court Surat", "type": "Family Court", "address": "Nanpura, Surat 395001", "lat": 21.1905, "lng": 72.8210},
    ],
    "patna": [
        {"name": "Patna High Court", "type": "High Court", "address": "Hartali Mor, Patna 800001", "lat": 25.6111, "lng": 85.1320},
        {"name": "District Court Patna", "type": "District Court", "address": "Bankipore, Patna 800001", "lat": 25.6095, "lng": 85.1370},
    ],
}

FILING_INFO = {
    "District Court": "File a plaint with court fees at the filing counter. Required: plaint copies, vakalatnama, ID proof, supporting documents.",
    "High Court": "File through an advocate. Court fees based on suit value. Required: memo of parties, plaint, certified copies of lower court orders.",
    "Supreme Court": "File Special Leave Petition (SLP) through Advocate-on-Record. Court fees: Rs 500-5000. E-filing available at sci.gov.in.",
    "Sessions Court": "FIR must be filed first. Case committed by Magistrate to Sessions Court for serious offences.",
    "Family Court": "File petition at Family Court. Court fees: Rs 100-500. Mandatory pre-litigation mediation in some states.",
    "Consumer Forum": "File complaint with Rs 0 fee (up to 5 lakh) at e-daakhil.nic.in. Required: complaint, bills, warranty card, correspondence.",
    "State Commission": "File online at e-daakhil.nic.in. Court fees based on claim amount.",
    "National Commission": "File at ncdrc.nic.in. Court fees as per schedule.",
}


@app.route("/api/court", methods=["GET"])
def get_court():
    case_type = request.args.get("case_type", "civil").lower()
    amount = request.args.get("amount", type=float, default=0)

    rules = COURT_RULES.get(case_type, COURT_RULES["civil"])

    court_name = rules[0]["court"]
    court_type = rules[0]["type"]

    if case_type in ("civil", "consumer"):
        for rule in rules:
            if amount <= rule.get("max_amount", float("inf")):
                court_name = rule["court"]
                court_type = rule["type"]
                break
    elif case_type == "criminal":
        court_name = "Sessions Court" if amount == 0 else rules[0]["court"]
        court_type = "Sessions Court" if amount == 0 else rules[0]["type"]

    address = COURT_ADDRESSES.get(court_type, "")
    filing_info = FILING_INFO.get(court_type, "")
    coords = COURT_COORDS.get(court_type, {})

    return jsonify({
        "court_name": court_name,
        "type": court_type,
        "address": address,
        "filing_info": filing_info,
        "lat": coords.get("lat"),
        "lng": coords.get("lng"),
    })


@app.route("/api/courts/nearby", methods=["GET"])
def get_nearby_courts():
    """Return nearby courts for a given city."""
    city = request.args.get("city", "pune").lower()
    courts = NEARBY_COURTS.get(city, NEARBY_COURTS.get("pune", []))
    return jsonify({"courts": courts, "city": city})


# ─── Worldwide Place Search (Nominatim + Overpass) ──────
import requests as http_requests
import threading as _threading

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"

# Multiple Overpass mirrors for reliability — tried in order
OVERPASS_MIRRORS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
# Backwards-compat alias (used elsewhere)
OVERPASS_URL = OVERPASS_MIRRORS[0]

# In-memory cache: { (city_lower, type): (timestamp, payload) }
_PLACES_CACHE = {}
_PLACES_CACHE_TTL = 60 * 30  # 30 minutes
_PLACES_CACHE_LOCK = _threading.Lock()

# Approx geocodes for popular Indian cities — used as instant fallback
# so we never block on Nominatim for the common case
_CITY_FALLBACK_GEO = {
    "mumbai":     (19.0760, 72.8777),
    "delhi":      (28.6139, 77.2090),
    "new delhi":  (28.6139, 77.2090),
    "bangalore":  (12.9716, 77.5946),
    "bengaluru":  (12.9716, 77.5946),
    "pune":       (18.5204, 73.8567),
    "hyderabad":  (17.3850, 78.4867),
    "chennai":    (13.0827, 80.2707),
    "kolkata":    (22.5726, 88.3639),
    "ahmedabad":  (23.0225, 72.5714),
    "jaipur":     (26.9124, 75.7873),
    "lucknow":    (26.8467, 80.9462),
    "chandigarh": (30.7333, 76.7794),
    "nagpur":     (21.1458, 79.0882),
    "bhopal":     (23.2599, 77.4126),
    "indore":     (22.7196, 75.8577),
    "surat":      (21.1702, 72.8311),
    "patna":      (25.5941, 85.1376),
}


@app.route("/api/search/defaults", methods=["GET"])
def search_defaults():
    """Return curated local lawyers as default contacts before user searches."""
    data_path = os.path.join(os.path.dirname(__file__), "data", "lawyers.json")
    try:
        with open(data_path) as f:
            lawyers = json.load(f)
        lawyers.sort(key=lambda l: l.get("win_rate", 0), reverse=True)
        places = []
        for l in lawyers:
            name = l.get("name", "")
            city = l.get("location", "")
            addr = l.get("office_address", "")
            places.append({
                "name": name,
                "lat": l.get("lat", 0),
                "lng": l.get("lng", 0),
                "address": addr,
                "phone": l.get("contact", ""),
                "email": l.get("email", ""),
                "website": "",
                "opening_hours": l.get("office_hours", ""),
                "description": l.get("description", ""),
                "type": "lawyer",
                "distance_km": None,
                "gmaps_place_url": f"https://www.google.com/maps/search/?api=1&query={urllib.parse.quote(name + ' ' + addr)}",
                "google_search_url": f"https://www.google.com/search?q={urllib.parse.quote(name + ' ' + city + ' lawyer phone contact')}",
                "specialization": l.get("specialization", "").title(),
                "fax": "",
                "experience_years": l.get("experience_years", 0),
                "win_rate": l.get("win_rate", 0),
                "education": l.get("education", ""),
                "bar_council_id": l.get("bar_council_id", ""),
                "languages": l.get("languages", []),
                "practice_areas": l.get("practice_areas", []),
                "location": city,
            })
        return jsonify({"places": places, "total": len(places)})
    except Exception as e:
        return jsonify({"places": [], "total": 0, "error": str(e)})


def _gmaps_url(place_type, city):
    q = f"{'lawyers' if place_type == 'lawyer' else 'courts'} near {city}"
    return f"https://www.google.com/maps/search/{urllib.parse.quote(q)}"


def _curated_lawyers_for_city(city_lower, lat, lng):
    """Lawyers from data/lawyers.json filtered by city, normalised to place schema."""
    out = []
    try:
        path = os.path.join(os.path.dirname(__file__), "data", "lawyers.json")
        with open(path, encoding="utf-8") as f:
            all_l = json.load(f)
        for l in all_l:
            loc = (l.get("location") or "").lower()
            if not city_lower or not loc:
                continue
            if not (city_lower in loc or loc in city_lower):
                continue
            p_lat = l.get("lat") or lat
            p_lng = l.get("lng") or lng
            dist_km = round(math.hypot((p_lat - lat) * 111.32,
                                       (p_lng - lng) * 111.32 * math.cos(math.radians(lat))), 1)
            full_addr = l.get("office_address") or l.get("location", "")
            out.append({
                "name": l.get("name", ""),
                "lat": p_lat, "lng": p_lng,
                "address": full_addr,
                "phone": l.get("contact", ""),
                "email": l.get("email", ""),
                "website": "",
                "opening_hours": l.get("office_hours", ""),
                "description": l.get("description", ""),
                "type": "lawyer",
                "distance_km": dist_km,
                "gmaps_place_url": f"https://www.google.com/maps/search/?api=1&query={urllib.parse.quote(l.get('name','') + ' ' + full_addr)}",
                "google_search_url": f"https://www.google.com/search?q={urllib.parse.quote(l.get('name','') + ' ' + l.get('location',''))}",
                "specialization": l.get("specialization", ""),
                "fax": "",
                "source": "curated",
                "experience_years": l.get("experience_years"),
                "win_rate": l.get("win_rate"),
                "languages": l.get("languages", []),
                "practice_areas": l.get("practice_areas", []),
            })
    except Exception as _e:
        app.logger.warning(f"curated lawyers load failed: {_e}")
    return out


def _curated_courts_for_city(city_lower, lat, lng):
    """Courts from NEARBY_COURTS for the given city, normalised to place schema."""
    out = []
    for c in NEARBY_COURTS.get(city_lower, []):
        p_lat = c.get("lat") or lat
        p_lng = c.get("lng") or lng
        dist_km = round(math.hypot((p_lat - lat) * 111.32,
                                   (p_lng - lng) * 111.32 * math.cos(math.radians(lat))), 1)
        out.append({
            "name": c.get("name", ""),
            "lat": p_lat, "lng": p_lng,
            "address": c.get("address", ""),
            "phone": "",
            "email": "",
            "website": "",
            "opening_hours": "Mon-Sat: 10:30 AM - 5:00 PM (court hours vary)",
            "description": c.get("type", ""),
            "type": "court",
            "distance_km": dist_km,
            "gmaps_place_url": f"https://www.google.com/maps/search/?api=1&query={urllib.parse.quote(c.get('name','') + ' ' + c.get('address',''))}",
            "google_search_url": f"https://www.google.com/search?q={urllib.parse.quote(c.get('name','') + ' ' + city_lower)}",
            "specialization": c.get("type", ""),
            "fax": "",
            "source": "curated",
        })
    return out


def _query_overpass(query):
    """Try each Overpass mirror with a fast timeout. Returns dict or None."""
    last_err = None
    for url in OVERPASS_MIRRORS:
        try:
            r = http_requests.post(
                url,
                data={"data": query},
                timeout=18,
                headers={"User-Agent": "NyayaSetu/1.0 (legal services)"},
            )
            if r.status_code != 200:
                last_err = f"{url} -> HTTP {r.status_code}"
                app.logger.info(f"Overpass non-200: {last_err}")
                continue
            return r.json()
        except Exception as e:
            last_err = f"{url} -> {e.__class__.__name__}: {e}"
            app.logger.info(f"Overpass failed: {last_err}")
            continue
    app.logger.warning(f"All Overpass mirrors failed. Last: {last_err}")
    return None


@app.route("/api/search/places", methods=["GET"])
def search_places():
    """Search lawyers/courts near a city. Combines live OSM/Overpass results with
    a curated fallback so the feature always returns useful data + a map URL."""
    city = request.args.get("city", "").strip()
    place_type = request.args.get("type", "lawyer")
    radius = min(request.args.get("radius", 15000, type=int), 50000)
    nocache = request.args.get("nocache") == "1"

    if not city:
        return jsonify({"error": "City name is required", "places": [], "center": None})

    city_lower = city.lower().strip()
    cache_key = (city_lower, place_type)

    # Cache hit
    if not nocache:
        with _PLACES_CACHE_LOCK:
            cached = _PLACES_CACHE.get(cache_key)
        if cached and (_time.time() - cached[0]) < _PLACES_CACHE_TTL:
            return jsonify({**cached[1], "cached": True})

    # 1. Geocode — instant fallback for known cities, else Nominatim
    lat = lng = None
    display_name = city
    if city_lower in _CITY_FALLBACK_GEO:
        lat, lng = _CITY_FALLBACK_GEO[city_lower]
    else:
        try:
            geo = http_requests.get(
                NOMINATIM_URL,
                params={"q": city, "format": "json", "limit": 1, "countrycodes": "in"},
                headers={"User-Agent": "NyayaSetu/1.0"},
                timeout=8,
            ).json()
            if geo:
                lat = float(geo[0]["lat"]); lng = float(geo[0]["lon"])
                display_name = geo[0].get("display_name", city)
        except Exception as e:
            app.logger.info(f"Nominatim failed: {e}")

    if lat is None:
        return jsonify({
            "error": f"Could not find '{city}'. Try a more specific name.",
            "places": [], "center": None,
            "google_maps_url": _gmaps_url(place_type, city),
        })

    # 2. Build & call Overpass (multi-mirror, fast timeout)
    def _build(r):
        if place_type == "lawyer":
            return (
                f'[out:json][timeout:20];'
                f'('
                f'node["office"~"lawyer|law_firm|advocate|notary"](around:{r},{lat},{lng});'
                f'node["amenity"="lawyers"](around:{r},{lat},{lng});'
                f'way["office"~"lawyer|law_firm"](around:{r},{lat},{lng});'
                f');out body center 60;'
            )
        return (
            f'[out:json][timeout:20];'
            f'('
            f'node["amenity"="courthouse"](around:{r},{lat},{lng});'
            f'way["amenity"="courthouse"](around:{r},{lat},{lng});'
            f'way["building"="courthouse"](around:{r},{lat},{lng});'
            f');out body center 60;'
        )

    overpass_data = _query_overpass(_build(radius))
    live_failed = overpass_data is None

    # 3. Always start with curated supplements (small, fast, reliable)
    if place_type == "lawyer":
        curated = _curated_lawyers_for_city(city_lower, lat, lng)
    else:
        curated = _curated_courts_for_city(city_lower, lat, lng)

    places = list(curated)
    seen = {p["name"].lower().strip() for p in places if p.get("name")}

    # 4. Merge in live Overpass results
    if overpass_data:
        for el in overpass_data.get("elements", []):
            tags = el.get("tags", {})
            name = tags.get("name", "")
            if not name:
                continue
            key = name.lower().strip()
            if key in seen:
                continue

            p_lat = el.get("lat") or (el.get("center") or {}).get("lat")
            p_lng = el.get("lon") or (el.get("center") or {}).get("lon")
            if not p_lat or not p_lng:
                continue
            seen.add(key)

            addr_parts = [tags[k] for k in ("addr:housenumber", "addr:street", "addr:city", "addr:postcode") if tags.get(k)]
            address = ", ".join(addr_parts) if addr_parts else tags.get("addr:full", "")

            phone = (tags.get("phone") or tags.get("contact:phone") or "").split(";")[0].strip()
            dist_km = round(math.hypot((p_lat - lat) * 111.32,
                                       (p_lng - lng) * 111.32 * math.cos(math.radians(lat))), 1)
            spec = tags.get("lawyer") or tags.get("speciality") or tags.get("healthcare:speciality") or ""

            places.append({
                "name": name,
                "lat": p_lat, "lng": p_lng,
                "address": address,
                "phone": phone,
                "email": tags.get("email") or tags.get("contact:email") or "",
                "website": tags.get("website") or tags.get("contact:website") or "",
                "opening_hours": tags.get("opening_hours") or "",
                "description": tags.get("description") or "",
                "type": place_type,
                "distance_km": dist_km,
                "gmaps_place_url": f"https://www.google.com/maps/search/?api=1&query={urllib.parse.quote(name + ' ' + (address or city))}",
                "google_search_url": f"https://www.google.com/search?q={urllib.parse.quote(name + ' ' + city + ' phone number contact')}",
                "specialization": spec,
                "fax": tags.get("fax") or tags.get("contact:fax") or "",
                "source": "osm",
            })

    # 5. Sort: curated first (always visible), then by distance
    places.sort(key=lambda p: (0 if p.get("source") == "curated" else 1, p.get("distance_km") or 0))

    payload = {
        "places": places[:60],
        "center": {"lat": lat, "lng": lng},
        "city": display_name,
        "total": len(places),
        "google_maps_url": _gmaps_url(place_type, city),
        "live_source": "osm" if not live_failed else "curated_only",
    }
    if live_failed and not places:
        payload["error"] = (
            "Live directory is temporarily unavailable. Use the map and "
            '"Open in Google Maps" link below to find ' +
            ("lawyers" if place_type == "lawyer" else "courts") + f" near {city}."
        )
    elif live_failed:
        payload["notice"] = "Showing curated listings (live directory temporarily unavailable)."

    # Cache successful result (only when we actually have places)
    if places:
        with _PLACES_CACHE_LOCK:
            _PLACES_CACHE[cache_key] = (_time.time(), payload)

    return jsonify(payload)


# ─── Document Analysis ──────────────────────────────────
@app.route("/api/analyze", methods=["POST"])
def analyze_case_file():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]
    if not file.filename:
        return jsonify({"error": "No file selected"}), 400

    if not allowed_file(file.filename):
        return jsonify({"error": "Unsupported file type. Use PDF, DOCX, or TXT."}), 400

    query = request.form.get("query", "").strip()
    analysis_raw = ""

    try:
        text = extract_text(file)
        if not text or len(text.strip()) < 50:
            return jsonify({"error": "Could not extract meaningful text from the file. Please check the document."}), 400

        analysis_raw = analyze_document(text, query if query else None) or ""

        # Parse JSON from LLM response
        analysis_text = analysis_raw.strip()
        if analysis_text.startswith("```"):
            analysis_text = analysis_text.split("\n", 1)[1]
            analysis_text = analysis_text.rsplit("```", 1)[0]

        analysis = json.loads(analysis_text)
        analysis["extracted_text_preview"] = text[:1000]
        analysis["total_characters"] = len(text)

        return jsonify(analysis)

    except json.JSONDecodeError:
        return jsonify({
            "error": "Failed to parse AI analysis. Please try again.",
            "raw_analysis": analysis_raw,
        }), 500
    except Exception as e:
        print(f"[ANALYZE ERROR] {type(e).__name__}: {e}")
        return jsonify({"error": f"Analysis failed: {str(e)}"}), 500


# ─── Lawyers from JSON (fallback) ───────────────────────
@app.route("/api/lawyers/local", methods=["GET"])
def get_lawyers_local():
    """Serve lawyers from local JSON when Supabase is unavailable."""
    data_path = os.path.join(os.path.dirname(__file__), "data", "lawyers.json")
    try:
        with open(data_path) as f:
            lawyers = json.load(f)
        case_type = request.args.get("case_type", "").lower()
        location = request.args.get("location", "").lower()
        if case_type:
            lawyers = [l for l in lawyers if l.get("specialization", "").lower() == case_type]
        if location:
            lawyers = [l for l in lawyers if location in l.get("location", "").lower()]
        lawyers.sort(key=lambda l: l.get("win_rate", 0), reverse=True)
        return jsonify({"lawyers": lawyers})
    except Exception as e:
        return jsonify({"lawyers": [], "error": str(e)})


# ─── Legal News Feed ────────────────────────────────────
@app.route("/api/news", methods=["GET"])
def legal_news():
    try:
        news = get_legal_news()
        return jsonify({"news": news, "count": len(news)})
    except Exception as e:
        print(f"[NEWS ERROR] {type(e).__name__}: {e}")
        return jsonify({"news": [], "count": 0, "error": str(e)})


# ─── Health ─────────────────────────────────────────────
@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "model": "Llama 3.3 70B (Groq)",
        "embeddings": "all-MiniLM-L6-v2 (local)",
        "prediction": "XGBoost (trained on 1,400+ cases)",
    })


# ─── Model Metrics ──────────────────────────────────────
@app.route("/api/metrics", methods=["GET"])
def model_metrics():
    metrics = get_metrics()
    return jsonify(metrics)


# ─── Research / IEEE Paper Endpoints ───────────────────────

_research_cache = None


def _load_research():
    global _research_cache
    if _research_cache is not None:
        return _research_cache
    rp = os.path.join(os.path.dirname(__file__), "models", "research_results.json")
    if not os.path.exists(rp):
        return None
    with open(rp) as f:
        _research_cache = json.load(f)
    return _research_cache


_NOT_READY = {"error": "Research results not generated yet. Run: python backend/research_evaluate.py"}


@app.route("/api/research/overview", methods=["GET"])
def research_overview():
    data = _load_research()
    if not data:
        return jsonify(_NOT_READY), 404
    metrics = get_metrics()
    ds = data.get("dataset_stats", {})
    return jsonify({
        "generated_at": data.get("generated_at"),
        "project": data.get("project"),
        "xgboost_metrics": metrics,
        "dataset_summary": {
            "cases": ds.get("cases", {}).get("count", 0),
            "legal_docs": ds.get("legal_docs", {}).get("count", 0),
            "lawyers": ds.get("lawyers", {}).get("count", 0),
            "n_features": ds.get("cases", {}).get("n_features", 0),
        },
        "system_components": [
            {"name": "Case Outcome Predictor", "type": "XGBoost Classifier",
             "features": 27, "accuracy": metrics.get("cv_accuracy")},
            {"name": "RAG Legal Advisor", "type": "ChromaDB + all-MiniLM-L6-v2",
             "docs": ds.get("legal_docs", {}).get("count", 0), "top_k": 5},
            {"name": "LLM Backend", "type": "Llama 3.3-70B via Groq API",
             "temperature": 0.3},
            {"name": "Explainability", "type": "SHAP TreeExplainer",
             "top_factors_shown": 6},
        ],
    })


@app.route("/api/research/baseline", methods=["GET"])
def research_baseline():
    data = _load_research()
    if not data:
        return jsonify(_NOT_READY), 404
    return jsonify({"models": data.get("baseline_comparison", [])})


@app.route("/api/research/rag-evaluation", methods=["GET"])
def research_rag_eval():
    data = _load_research()
    if not data:
        return jsonify(_NOT_READY), 404
    evals = data.get("rag_evaluation", [])
    # Aggregate quality label distribution
    label_dist = {}
    for e in evals:
        lbl = e.get("quality_label", "Unknown")
        label_dist[lbl] = label_dist.get(lbl, 0) + 1
    avg_retrieval = (
        round(sum(e.get("retrieval_relevance_score", 0) for e in evals) / len(evals), 3)
        if evals else 0
    )
    return jsonify({
        "evaluations": evals,
        "summary": {
            "total_queries": len(evals),
            "quality_label_distribution": label_dist,
            "avg_retrieval_relevance": avg_retrieval,
        },
    })


@app.route("/api/research/error-analysis", methods=["GET"])
def research_error_analysis():
    data = _load_research()
    if not data:
        return jsonify(_NOT_READY), 404
    metrics = get_metrics()
    return jsonify({
        "errors": data.get("error_analysis", []),
        "confusion_matrix": metrics.get("confusion_matrix"),
        "outcome_classes": metrics.get("outcome_classes"),
        "per_class": metrics.get("per_class"),
        "total_errors": len(data.get("error_analysis", [])),
    })


@app.route("/api/research/ablation", methods=["GET"])
def research_ablation():
    data = _load_research()
    if not data:
        return jsonify(_NOT_READY), 404
    return jsonify(data.get("ablation_study", {}))


@app.route("/api/research/dataset-stats", methods=["GET"])
def research_dataset_stats():
    data = _load_research()
    if not data:
        return jsonify(_NOT_READY), 404
    return jsonify(data.get("dataset_stats", {}))


# ═══════════════════════════════════════════════════════════
#  ADMIN PANEL API
# ═══════════════════════════════════════════════════════════

ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "admin123")
_admin_tokens = {}  # token -> expiry timestamp


def admin_required(f):
    """Simple token-based admin auth decorator."""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get("Authorization", "").replace("Bearer ", "")
        if not token or token not in _admin_tokens or _admin_tokens[token] < _time.time():
            _admin_tokens.pop(token, None)
            return jsonify({"error": "Unauthorized"}), 401
        return f(*args, **kwargs)
    return decorated


@app.route("/api/admin/login", methods=["POST"])
def admin_login():
    data = request.get_json() or {}
    password = data.get("password", "")
    if not secrets.compare_digest(password, ADMIN_PASSWORD):
        return jsonify({"error": "Invalid password"}), 401
    token = secrets.token_hex(32)
    _admin_tokens[token] = _time.time() + 86400  # 24h expiry
    return jsonify({"token": token})


@app.route("/api/admin/stats", methods=["GET"])
@admin_required
def admin_stats():
    """Dashboard statistics."""
    stats = {
        "total_sessions": 0,
        "total_messages": 0,
        "total_predictions": 0,
        "total_lawyers": 0,
        "prediction_distribution": {},
        "case_type_distribution": {},
        "recent_activity": [],
        "messages_by_role": {"user": 0, "assistant": 0},
        "avg_confidence": 0,
        "knowledge_base_docs": 0,
    }

    # ChromaDB stats
    try:
        from services.rag_service import collection as chroma_collection
        stats["knowledge_base_docs"] = chroma_collection.count()
    except Exception:
        pass

    if not supabase:
        return jsonify(stats)

    try:
        # Total unique sessions
        msg_result = supabase.table("messages").select("session_id", count="exact").execute()
        sessions = set()
        for row in msg_result.data:
            sessions.add(row["session_id"])
        stats["total_sessions"] = len(sessions)
        stats["total_messages"] = msg_result.count if msg_result.count else len(msg_result.data)

        # Messages by role
        user_msgs = supabase.table("messages").select("id", count="exact").eq("role", "user").execute()
        asst_msgs = supabase.table("messages").select("id", count="exact").eq("role", "assistant").execute()
        stats["messages_by_role"]["user"] = user_msgs.count if user_msgs.count else 0
        stats["messages_by_role"]["assistant"] = asst_msgs.count if asst_msgs.count else 0

        # Predictions
        pred_result = supabase.table("predictions").select("*").order("created_at", desc=True).limit(500).execute()
        stats["total_predictions"] = len(pred_result.data)

        # Prediction distribution
        pred_dist = {}
        case_dist = {}
        confidence_sum = 0
        for p in pred_result.data:
            outcome = p.get("prediction", "unknown")
            pred_dist[outcome] = pred_dist.get(outcome, 0) + 1
            ct = p.get("case_type", "unknown")
            case_dist[ct] = case_dist.get(ct, 0) + 1
            confidence_sum += p.get("confidence", 0)

        stats["prediction_distribution"] = pred_dist
        stats["case_type_distribution"] = case_dist
        stats["avg_confidence"] = round(confidence_sum / max(len(pred_result.data), 1), 2)

        # Lawyers
        lawyers_result = supabase.table("lawyers").select("id", count="exact").execute()
        stats["total_lawyers"] = lawyers_result.count if lawyers_result.count else 0

        # Recent activity (last 20 messages)
        recent = supabase.table("messages").select("session_id, role, content, created_at").order("created_at", desc=True).limit(20).execute()
        stats["recent_activity"] = [
            {"session_id": r["session_id"], "role": r["role"], "content": r["content"][:120], "created_at": r["created_at"]}
            for r in recent.data
        ]

    except Exception as e:
        stats["error"] = str(e)

    return jsonify(stats)


@app.route("/api/admin/sessions", methods=["GET"])
@admin_required
def admin_sessions():
    """List all chat sessions with message counts."""
    if not supabase:
        return jsonify({"sessions": [], "error": "Database not configured"})

    try:
        result = supabase.table("messages").select("session_id, role, created_at").order("created_at", desc=True).limit(2000).execute()
        session_map = {}
        for row in result.data:
            sid = row["session_id"]
            if sid not in session_map:
                session_map[sid] = {"session_id": sid, "message_count": 0, "last_active": row["created_at"], "user_messages": 0}
            session_map[sid]["message_count"] += 1
            if row["role"] == "user":
                session_map[sid]["user_messages"] += 1

        sessions = sorted(session_map.values(), key=lambda s: s["last_active"], reverse=True)

        page = request.args.get("page", 1, type=int)
        per_page = request.args.get("per_page", 20, type=int)
        start = (page - 1) * per_page
        end = start + per_page

        return jsonify({
            "sessions": sessions[start:end],
            "total": len(sessions),
            "page": page,
            "per_page": per_page,
        })
    except Exception as e:
        return jsonify({"sessions": [], "error": str(e)})


@app.route("/api/admin/sessions/<session_id>/messages", methods=["GET"])
@admin_required
def admin_session_messages(session_id):
    """Get all messages for a specific session."""
    if not supabase:
        return jsonify({"messages": [], "error": "Database not configured"})

    try:
        result = supabase.table("messages").select("*").eq("session_id", session_id).order("created_at").execute()
        return jsonify({"messages": result.data, "session_id": session_id})
    except Exception as e:
        return jsonify({"messages": [], "error": str(e)})


@app.route("/api/admin/predictions", methods=["GET"])
@admin_required
def admin_predictions():
    """List all predictions with pagination and filtering."""
    if not supabase:
        return jsonify({"predictions": [], "error": "Database not configured"})

    try:
        query = supabase.table("predictions").select("*").order("created_at", desc=True)

        outcome_filter = request.args.get("outcome", "")
        case_type_filter = request.args.get("case_type", "")
        if outcome_filter:
            query = query.eq("prediction", outcome_filter)
        if case_type_filter:
            query = query.eq("case_type", case_type_filter)

        page = request.args.get("page", 1, type=int)
        per_page = request.args.get("per_page", 20, type=int)
        start = (page - 1) * per_page
        end = start + per_page - 1
        result = query.range(start, end).execute()

        # Get total count
        count_query = supabase.table("predictions").select("id", count="exact")
        if outcome_filter:
            count_query = count_query.eq("prediction", outcome_filter)
        if case_type_filter:
            count_query = count_query.eq("case_type", case_type_filter)
        count_result = count_query.execute()

        return jsonify({
            "predictions": result.data,
            "total": count_result.count if count_result.count else len(result.data),
            "page": page,
            "per_page": per_page,
        })
    except Exception as e:
        return jsonify({"predictions": [], "error": str(e)})


@app.route("/api/admin/lawyers", methods=["GET"])
@admin_required
def admin_lawyers():
    """List all lawyers."""
    if not supabase:
        # Fallback to local JSON
        data_path = os.path.join(os.path.dirname(__file__), "data", "lawyers.json")
        try:
            with open(data_path) as f:
                lawyers = json.load(f)
            return jsonify({"lawyers": lawyers, "source": "local"})
        except Exception as e:
            return jsonify({"lawyers": [], "error": str(e)})

    try:
        result = supabase.table("lawyers").select("*").order("win_rate", desc=True).execute()
        return jsonify({"lawyers": result.data, "source": "supabase"})
    except Exception as e:
        return jsonify({"lawyers": [], "error": str(e)})


@app.route("/api/admin/lawyers", methods=["POST"])
@admin_required
def admin_create_lawyer():
    """Create a new lawyer."""
    data = request.get_json()
    if not data or not data.get("name") or not data.get("specialization"):
        return jsonify({"error": "Name and specialization are required"}), 400

    if not supabase:
        return jsonify({"error": "Database not configured"}), 503

    try:
        lawyer = {
            "name": data["name"],
            "specialization": data["specialization"].lower(),
            "experience_years": data.get("experience_years", 0),
            "win_rate": data.get("win_rate", 0.0),
            "jurisdiction": data.get("jurisdiction", ""),
            "location": data.get("location", ""),
            "contact": data.get("contact", ""),
        }
        result = supabase.table("lawyers").insert(lawyer).execute()
        return jsonify({"lawyer": result.data[0] if result.data else lawyer, "message": "Lawyer created"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/admin/lawyers/<lawyer_id>", methods=["PUT"])
@admin_required
def admin_update_lawyer(lawyer_id):
    """Update an existing lawyer."""
    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    if not supabase:
        return jsonify({"error": "Database not configured"}), 503

    try:
        update_fields = {}
        for field in ["name", "specialization", "experience_years", "win_rate", "jurisdiction", "location", "contact"]:
            if field in data:
                update_fields[field] = data[field]

        if "specialization" in update_fields:
            update_fields["specialization"] = update_fields["specialization"].lower()

        result = supabase.table("lawyers").update(update_fields).eq("id", lawyer_id).execute()
        return jsonify({"lawyer": result.data[0] if result.data else {}, "message": "Lawyer updated"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/admin/lawyers/<lawyer_id>", methods=["DELETE"])
@admin_required
def admin_delete_lawyer(lawyer_id):
    """Delete a lawyer."""
    if not supabase:
        return jsonify({"error": "Database not configured"}), 503

    try:
        supabase.table("lawyers").delete().eq("id", lawyer_id).execute()
        return jsonify({"message": "Lawyer deleted"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/admin/knowledge-base", methods=["GET"])
@admin_required
def admin_knowledge_base():
    """ChromaDB knowledge base stats and documents."""
    try:
        from services.rag_service import collection as chroma_collection
        count = chroma_collection.count()
        # Get sample documents
        sample = chroma_collection.peek(limit=50)
        docs = []
        for i in range(len(sample["ids"])):
            docs.append({
                "id": sample["ids"][i],
                "title": sample["metadatas"][i].get("title", ""),
                "section": sample["metadatas"][i].get("section", ""),
                "act": sample["metadatas"][i].get("act", ""),
                "category": sample["metadatas"][i].get("category", ""),
                "content_preview": sample["documents"][i][:200] if sample["documents"][i] else "",
            })
        return jsonify({"total_documents": count, "documents": docs})
    except Exception as e:
        return jsonify({"total_documents": 0, "documents": [], "error": str(e)})


@app.route("/api/admin/system", methods=["GET"])
@admin_required
def admin_system():
    """System health and configuration."""
    import platform

    system_info = {
        "python_version": platform.python_version(),
        "platform": platform.platform(),
        "services": {
            "supabase": {"status": "connected" if supabase else "disconnected", "url": SUPABASE_URL or "Not set"},
            "groq_llm": {"status": "configured" if os.getenv("GROQ_API_KEY") else "not configured", "model": "Llama 3.3 70B"},
            "chromadb": {"status": "unknown", "documents": 0},
            "prediction_model": {"status": "unknown", "type": "XGBoost"},
        },
        "environment": {
            "SUPABASE_URL": "set" if SUPABASE_URL else "missing",
            "SUPABASE_KEY": "set" if SUPABASE_KEY else "missing",
            "GROQ_API_KEY": "set" if os.getenv("GROQ_API_KEY") else "missing",
            "ADMIN_PASSWORD": "set (custom)" if os.getenv("ADMIN_PASSWORD") else "set (default)",
        },
        "model_metrics": get_metrics(),
    }

    # Check ChromaDB
    try:
        from services.rag_service import collection as chroma_collection
        count = chroma_collection.count()
        system_info["services"]["chromadb"]["status"] = "connected"
        system_info["services"]["chromadb"]["documents"] = count
    except Exception:
        system_info["services"]["chromadb"]["status"] = "error"

    # Check prediction model
    try:
        from services.prediction_service import _model
        system_info["services"]["prediction_model"]["status"] = "loaded" if _model else "not loaded"
    except Exception:
        system_info["services"]["prediction_model"]["status"] = "error"

    return jsonify(system_info)


@app.route("/api/admin/messages/search", methods=["GET"])
@admin_required
def admin_search_messages():
    """Search messages across all sessions."""
    query_text = request.args.get("q", "").strip()
    if not query_text or not supabase:
        return jsonify({"messages": []})

    try:
        result = supabase.table("messages").select("*").ilike("content", f"%{query_text}%").order("created_at", desc=True).limit(50).execute()
        return jsonify({"messages": result.data, "query": query_text})
    except Exception as e:
        return jsonify({"messages": [], "error": str(e)})


# ═══════════════════════════════════════════════════════════
#  PUBLIC AUTH API  (register / login / forgot) — Supabase Auth
# ═══════════════════════════════════════════════════════════

@app.route("/api/auth/register", methods=["POST"])
def auth_register():
    """Public sign-up using Supabase Auth."""
    data = request.get_json()
    if not data or not data.get("email"):
        return jsonify({"error": "Email is required"}), 400

    if not supabase:
        return jsonify({"error": "Database not configured"}), 503

    email = data["email"].strip().lower()
    name = data.get("name", "").strip() or email.split("@")[0]
    password = data.get("password", "")

    if not password or len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400

    referral_code = _generate_referral_code()
    metadata = {
        "name": name,
        "plan": "Free",
        "status": "active",
        "referral_code": referral_code,
    }
    if data.get("referral_code"):
        metadata["referred_by"] = data["referral_code"].strip()

    try:
        result = supabase.auth.sign_up({
            "email": email,
            "password": password,
            "options": {"data": metadata},
        })

        if not result.user:
            return jsonify({"error": "Registration failed. Please try again."}), 500

        user = {
            "id": str(result.user.id),
            "email": result.user.email,
            "name": name,
            "plan": "Free",
            "status": "active",
            "referral_code": referral_code,
            "avatar": name[0].upper() if name else "U",
        }
        return jsonify({"user": user, "message": "Account created"})

    except Exception as e:
        err = str(e)
        if "already registered" in err.lower() or "already been registered" in err.lower():
            return jsonify({"error": "An account with this email already exists. Please sign in."}), 409
        if "rate limit" in err.lower():
            return jsonify({"error": "Too many attempts. Please wait a moment and try again."}), 429
        if "invalid" in err.lower() and "email" in err.lower():
            return jsonify({"error": "Please enter a valid email address."}), 400
        return jsonify({"error": str(e)}), 500


@app.route("/api/auth/login", methods=["POST"])
def auth_login():
    """Public login using Supabase Auth."""
    data = request.get_json()
    if not data or not data.get("email"):
        return jsonify({"error": "Email is required"}), 400

    if not supabase:
        return jsonify({"error": "Database not configured"}), 503

    email = data["email"].strip().lower()
    password = data.get("password", "")

    if not password:
        return jsonify({"error": "Password is required"}), 400

    try:
        result = supabase.auth.sign_in_with_password({
            "email": email,
            "password": password,
        })

        if not result.user:
            return jsonify({"error": "Invalid email or password"}), 401

        meta = result.user.user_metadata or {}
        user = {
            "id": str(result.user.id),
            "email": result.user.email,
            "name": meta.get("name", email.split("@")[0]),
            "plan": meta.get("plan", "Free"),
            "status": meta.get("status", "active"),
            "referral_code": meta.get("referral_code", ""),
            "avatar": meta.get("name", email)[0].upper() if meta.get("name") or email else "U",
            "access_token": result.session.access_token if result.session else None,
        }

        if meta.get("status") == "banned":
            return jsonify({"error": "This account has been banned."}), 403
        if meta.get("status") == "suspended":
            return jsonify({"error": "This account is suspended. Contact support."}), 403

        return jsonify({"user": user, "message": "Login successful"})

    except Exception as e:
        err = str(e)
        if "invalid" in err.lower() and ("credentials" in err.lower() or "password" in err.lower()):
            return jsonify({"error": "Invalid email or password"}), 401
        if "not found" in err.lower() or "no user" in err.lower():
            return jsonify({"error": "No account found with this email"}), 404
        if "rate limit" in err.lower():
            return jsonify({"error": "Too many attempts. Please wait a moment and try again."}), 429
        if "not confirmed" in err.lower() or "confirm" in err.lower():
            return jsonify({"error": "Please verify your email address before signing in."}), 403
        return jsonify({"error": str(e)}), 500


@app.route("/api/auth/forgot", methods=["POST"])
def auth_forgot():
    """Password reset via Supabase Auth."""
    data = request.get_json()
    email = (data.get("email", "") if data else "").strip().lower()
    if not email:
        return jsonify({"error": "Email is required"}), 400

    if supabase:
        try:
            supabase.auth.reset_password_email(email)
        except Exception:
            pass  # Don't reveal if email exists

    return jsonify({"message": "If an account exists, a reset link has been sent."})


# ═══════════════════════════════════════════════════════════
#  USER MANAGEMENT API
# ═══════════════════════════════════════════════════════════

PLANS = ["Free", "Basic", "Pro", "Enterprise"]


def _generate_referral_code(length=8):
    """Generate a unique alphanumeric referral code."""
    chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    return "NYS-" + "".join(secrets.choice(chars) for _ in range(length))


@app.route("/api/admin/users", methods=["GET"])
@admin_required
def admin_users():
    """List all registered users with pagination, search, and filtering."""
    if not supabase:
        return jsonify({"users": [], "total": 0, "error": "Database not configured"})

    try:
        page = request.args.get("page", 1, type=int)
        per_page = request.args.get("per_page", 20, type=int)
        search = request.args.get("search", "").strip()
        plan_filter = request.args.get("plan", "").strip()
        status_filter = request.args.get("status", "").strip()
        sort_by = request.args.get("sort", "created_at")
        sort_dir = request.args.get("dir", "desc")

        # Build count query
        count_q = supabase.table("users").select("id", count="exact")
        if search:
            count_q = count_q.or_(f"email.ilike.%{search}%,name.ilike.%{search}%,referral_code.ilike.%{search}%")
        if plan_filter:
            count_q = count_q.eq("plan", plan_filter)
        if status_filter:
            count_q = count_q.eq("status", status_filter)
        count_result = count_q.execute()
        total = count_result.count if count_result.count else 0

        # Build data query
        query = supabase.table("users").select("*")
        if search:
            query = query.or_(f"email.ilike.%{search}%,name.ilike.%{search}%,referral_code.ilike.%{search}%")
        if plan_filter:
            query = query.eq("plan", plan_filter)
        if status_filter:
            query = query.eq("status", status_filter)

        if sort_by in ("created_at", "name", "email", "plan", "status"):
            query = query.order(sort_by, desc=(sort_dir == "desc"))
        else:
            query = query.order("created_at", desc=True)

        start = (page - 1) * per_page
        end = start + per_page - 1
        result = query.range(start, end).execute()

        return jsonify({
            "users": result.data,
            "total": total,
            "page": page,
            "per_page": per_page,
        })
    except Exception as e:
        return jsonify({"users": [], "total": 0, "error": str(e)})


@app.route("/api/admin/users/stats", methods=["GET"])
@admin_required
def admin_users_stats():
    """Get user stats for the dashboard."""
    if not supabase:
        return jsonify({"total": 0, "by_plan": {}, "by_status": {}, "recent_signups": []})

    try:
        all_users = supabase.table("users").select("*").order("created_at", desc=True).limit(1000).execute()
        users = all_users.data

        by_plan = {}
        by_status = {}
        referral_count = 0
        for u in users:
            plan = u.get("plan", "Free")
            by_plan[plan] = by_plan.get(plan, 0) + 1
            status = u.get("status", "active")
            by_status[status] = by_status.get(status, 0) + 1
            if u.get("referred_by"):
                referral_count += 1

        return jsonify({
            "total": len(users),
            "by_plan": by_plan,
            "by_status": by_status,
            "referral_signups": referral_count,
            "recent_signups": [
                {"id": u["id"], "email": u.get("email", ""), "name": u.get("name", ""), "plan": u.get("plan", "Free"), "created_at": u.get("created_at")}
                for u in users[:10]
            ],
        })
    except Exception as e:
        return jsonify({"total": 0, "error": str(e)})


@app.route("/api/admin/users", methods=["POST"])
@admin_required
def admin_create_user():
    """Create a new user account."""
    data = request.get_json()
    if not data or not data.get("email"):
        return jsonify({"error": "Email is required"}), 400

    if not supabase:
        return jsonify({"error": "Database not configured"}), 503

    email = data["email"].strip().lower()
    name = data.get("name", "").strip()
    plan = data.get("plan", "Free")
    if plan not in PLANS:
        return jsonify({"error": f"Invalid plan. Must be one of: {', '.join(PLANS)}"}), 400

    try:
        # Check if email already exists
        existing = supabase.table("users").select("id").eq("email", email).execute()
        if existing.data:
            return jsonify({"error": "A user with this email already exists"}), 409

        user = {
            "email": email,
            "name": name,
            "plan": plan,
            "status": data.get("status", "active"),
            "referral_code": _generate_referral_code(),
        }
        if data.get("referred_by"):
            user["referred_by"] = data["referred_by"].strip()

        result = supabase.table("users").insert(user).execute()
        return jsonify({"user": result.data[0] if result.data else user, "message": "User created"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/admin/users/<user_id>", methods=["PUT"])
@admin_required
def admin_update_user(user_id):
    """Update user details (name, email, plan, status)."""
    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    if not supabase:
        return jsonify({"error": "Database not configured"}), 503

    try:
        update_fields = {}
        for field in ["name", "email", "plan", "status"]:
            if field in data:
                update_fields[field] = data[field]

        if "email" in update_fields:
            update_fields["email"] = update_fields["email"].strip().lower()

        if "plan" in update_fields and update_fields["plan"] not in PLANS:
            return jsonify({"error": f"Invalid plan. Must be one of: {', '.join(PLANS)}"}), 400

        result = supabase.table("users").update(update_fields).eq("id", user_id).execute()
        return jsonify({"user": result.data[0] if result.data else {}, "message": "User updated"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/admin/users/<user_id>/plan", methods=["PUT"])
@admin_required
def admin_change_plan(user_id):
    """Upgrade or downgrade a user's plan."""
    data = request.get_json()
    new_plan = data.get("plan", "") if data else ""
    if new_plan not in PLANS:
        return jsonify({"error": f"Invalid plan. Must be one of: {', '.join(PLANS)}"}), 400

    if not supabase:
        return jsonify({"error": "Database not configured"}), 503

    try:
        result = supabase.table("users").update({"plan": new_plan}).eq("id", user_id).execute()
        return jsonify({"user": result.data[0] if result.data else {}, "message": f"Plan changed to {new_plan}"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/admin/users/<user_id>/status", methods=["PUT"])
@admin_required
def admin_change_status(user_id):
    """Activate, suspend, or ban a user."""
    data = request.get_json()
    new_status = data.get("status", "") if data else ""
    if new_status not in ("active", "suspended", "banned"):
        return jsonify({"error": "Status must be: active, suspended, or banned"}), 400

    if not supabase:
        return jsonify({"error": "Database not configured"}), 503

    try:
        result = supabase.table("users").update({"status": new_status}).eq("id", user_id).execute()
        return jsonify({"user": result.data[0] if result.data else {}, "message": f"User status changed to {new_status}"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/admin/users/<user_id>", methods=["DELETE"])
@admin_required
def admin_delete_user(user_id):
    """Delete a user account permanently."""
    if not supabase:
        return jsonify({"error": "Database not configured"}), 503

    try:
        supabase.table("users").delete().eq("id", user_id).execute()
        return jsonify({"message": "User deleted"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/admin/users/<user_id>/referral-code", methods=["POST"])
@admin_required
def admin_regenerate_referral(user_id):
    """Generate or regenerate a referral code for a user."""
    if not supabase:
        return jsonify({"error": "Database not configured"}), 503

    try:
        new_code = _generate_referral_code()
        result = supabase.table("users").update({"referral_code": new_code}).eq("id", user_id).execute()
        return jsonify({"referral_code": new_code, "user": result.data[0] if result.data else {}, "message": "Referral code regenerated"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/admin/referrals", methods=["GET"])
@admin_required
def admin_referrals():
    """Get referral analytics — who referred whom, usage stats."""
    if not supabase:
        return jsonify({"referrals": [], "stats": {}, "error": "Database not configured"})

    try:
        all_users = supabase.table("users").select("id, email, name, plan, referral_code, referred_by, created_at, status").order("created_at", desc=True).limit(1000).execute()
        users = all_users.data

        # Build referral map: code -> list of referred users
        code_to_owner = {}
        referral_map = {}
        for u in users:
            if u.get("referral_code"):
                code_to_owner[u["referral_code"]] = u
            if u.get("referred_by"):
                code = u["referred_by"]
                if code not in referral_map:
                    referral_map[code] = []
                referral_map[code].append(u)

        referrals = []
        for code, owner in code_to_owner.items():
            referred = referral_map.get(code, [])
            referrals.append({
                "code": code,
                "owner_id": owner["id"],
                "owner_email": owner.get("email", ""),
                "owner_name": owner.get("name", ""),
                "referral_count": len(referred),
                "referred_users": [
                    {"id": r["id"], "email": r.get("email", ""), "name": r.get("name", ""), "plan": r.get("plan", "Free"), "created_at": r.get("created_at")}
                    for r in referred
                ],
            })

        # Sort by referral count descending
        referrals.sort(key=lambda r: r["referral_count"], reverse=True)

        total_codes = len(code_to_owner)
        active_codes = sum(1 for c in referrals if c["referral_count"] > 0)
        total_referred = sum(c["referral_count"] for c in referrals)

        return jsonify({
            "referrals": referrals,
            "stats": {
                "total_codes": total_codes,
                "active_codes": active_codes,
                "total_referred": total_referred,
                "conversion_rate": round(active_codes / max(total_codes, 1) * 100, 1),
            },
        })
    except Exception as e:
        return jsonify({"referrals": [], "stats": {}, "error": str(e)})


@app.route("/api/admin/referrals/generate-batch", methods=["POST"])
@admin_required
def admin_generate_batch_codes():
    """Generate a batch of standalone referral codes (not tied to a user)."""
    data = request.get_json() or {}
    count = min(data.get("count", 5), 50)
    prefix = data.get("prefix", "NYS")

    codes = []
    chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    for _ in range(count):
        code = f"{prefix}-" + "".join(secrets.choice(chars) for _ in range(8))
        codes.append(code)

    return jsonify({"codes": codes, "count": len(codes), "message": f"Generated {len(codes)} referral codes"})


if __name__ == "__main__":
    # Validate critical environment variables
    if not os.getenv("GROQ_API_KEY"):
        print("[STARTUP WARNING] GROQ_API_KEY not set — LLM chat will fail")
    load_model()
    port = int(os.getenv("PORT", "5001"))
    app.run(debug=False, use_reloader=False, host="0.0.0.0", port=port)

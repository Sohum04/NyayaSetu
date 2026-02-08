"""
Fetches live Indian legal / parliamentary news from multiple RSS sources.
Falls back to curated static news if feeds are unreachable.
Caches results for 15 minutes to avoid hammering feeds.
"""

import time
import hashlib
import feedparser
import requests
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor, as_completed

# ─── Cache ───────────────────────────────────────────────
_cache = {"data": None, "ts": 0}
CACHE_TTL = 900  # 15 minutes

# ─── RSS Feeds ───────────────────────────────────────────
FEEDS = [
    {
        "url": "https://www.barandbench.com/feed",
        "source": "Bar & Bench",
        "category": "Legal News",
    },
    {
        "url": "https://www.livelaw.in/feed",
        "source": "LiveLaw",
        "category": "Court Updates",
    },
    {
        "url": "https://www.scobserver.in/feed/",
        "source": "SC Observer",
        "category": "Supreme Court",
    },
    {
        "url": "http://legislative.gov.in/feeds/acts-of-parliament.xml",
        "source": "Parliament of India",
        "category": "New Legislation",
    },
    {
        "url": "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3",
        "source": "PIB (Law & Justice)",
        "category": "Government",
    },
]

# ─── Static fallback news (always available) ────────────
STATIC_NEWS = [
    {
        "id": "static-1",
        "title": "Bharatiya Nyaya Sanhita (BNS) 2023 replaces Indian Penal Code — Key Changes",
        "summary": "The new BNS introduces community service as punishment, defines terrorism for the first time, and modernizes colonial-era provisions including Section 377 reform.",
        "source": "Parliament of India",
        "category": "New Legislation",
        "date": "2024-07-01",
        "url": "https://legislative.gov.in",
        "isLive": False,
    },
    {
        "id": "static-2",
        "title": "Bharatiya Nagarik Suraksha Sanhita (BNSS) 2023 — New Criminal Procedure Code",
        "summary": "BNSS replaces CrPC with mandatory forensic investigation for 7+ year offences, electronic FIR filing, and zero FIR system nationwide.",
        "source": "Parliament of India",
        "category": "New Legislation",
        "date": "2024-07-01",
        "url": "https://legislative.gov.in",
        "isLive": False,
    },
    {
        "id": "static-3",
        "title": "Bharatiya Sakshya Adhiniyam (BSA) 2023 — New Evidence Act",
        "summary": "BSA replaces the Indian Evidence Act 1872, recognizing electronic records, digital signatures, and admissibility of WhatsApp/email as evidence.",
        "source": "Parliament of India",
        "category": "New Legislation",
        "date": "2024-07-01",
        "url": "https://legislative.gov.in",
        "isLive": False,
    },
    {
        "id": "static-4",
        "title": "Digital Personal Data Protection Act 2023 — DPDP Rules Expected",
        "summary": "The DPDP Act establishes Data Protection Board, consent-based processing, and penalties up to ₹250 crore. Rules for implementation expected shortly.",
        "source": "Ministry of Electronics & IT",
        "category": "Data Privacy",
        "date": "2024-06-15",
        "url": "https://www.meity.gov.in",
        "isLive": False,
    },
    {
        "id": "static-5",
        "title": "Supreme Court upholds validity of Section 6A of Citizenship Act in Assam NRC case",
        "summary": "A Constitution Bench upheld the provision that grants citizenship to migrants who entered Assam before 1971, rejecting challenges based on Article 14 and 355.",
        "source": "Supreme Court",
        "category": "Supreme Court",
        "date": "2024-10-17",
        "url": "https://sci.gov.in",
        "isLive": False,
    },
    {
        "id": "static-6",
        "title": "Mediation Act 2023 comes into force — Institutional mediation framework",
        "summary": "The Act provides for pre-litigation mediation, establishes Mediation Council of India, and mandates online mediation. Aims to reduce court backlog of 5 crore+ pending cases.",
        "source": "Ministry of Law & Justice",
        "category": "Legal Reform",
        "date": "2024-09-09",
        "url": "https://legalaffairs.gov.in",
        "isLive": False,
    },
    {
        "id": "static-7",
        "title": "Telecommunications Act 2023 replaces Indian Telegraph Act 1885",
        "summary": "New framework for spectrum management, right of way provisions, and government powers for lawful interception. Introduces regulatory sandbox for telecom innovation.",
        "source": "Parliament of India",
        "category": "New Legislation",
        "date": "2024-06-21",
        "url": "https://legislative.gov.in",
        "isLive": False,
    },
    {
        "id": "static-8",
        "title": "Supreme Court: Right to be Forgotten recognised under Right to Privacy",
        "summary": "The Court directed that individuals may seek removal of personal data from search engines and databases where information is no longer relevant or necessary.",
        "source": "SC Observer",
        "category": "Supreme Court",
        "date": "2024-11-20",
        "url": "https://scobserver.in",
        "isLive": False,
    },
    {
        "id": "static-9",
        "title": "Jan Vishwas (Amendment of Provisions) Act 2023 decriminalizes 180+ offences",
        "summary": "The Act converts imprisonment penalties to fines across 42 laws, removing criminal provisions for minor technical violations in business and environmental regulations.",
        "source": "Parliament of India",
        "category": "Legal Reform",
        "date": "2024-04-01",
        "url": "https://legislative.gov.in",
        "isLive": False,
    },
    {
        "id": "static-10",
        "title": "E-Courts Phase III approved — ₹7,210 crore for digital judiciary infrastructure",
        "summary": "Cabinet approves Phase III of e-Courts project for digitization of all district courts, virtual hearings, AI-assisted case management, and digital case records.",
        "source": "PIB (Law & Justice)",
        "category": "Government",
        "date": "2024-08-10",
        "url": "https://ecourts.gov.in",
        "isLive": False,
    },
]


def _parse_date(entry):
    """Extract a date string from a feed entry."""
    for field in ("published_parsed", "updated_parsed"):
        t = entry.get(field)
        if t:
            try:
                return datetime(*t[:6]).strftime("%Y-%m-%d")
            except Exception:
                pass
    return datetime.now().strftime("%Y-%m-%d")


def _clean_html(text):
    """Strip HTML tags from text."""
    import re
    return re.sub(r"<[^>]+>", "", text or "").strip()


def _fetch_feed(feed_info):
    """Parse a single RSS feed, return list of news items."""
    items = []
    try:
        # Fetch with timeout to avoid blocking
        resp = requests.get(
            feed_info["url"],
            headers={"User-Agent": "NyayaSetu/1.0 Legal-News-Aggregator"},
            timeout=5,
        )
        resp.raise_for_status()
        d = feedparser.parse(resp.content)
        for entry in d.entries[:5]:  # top 5 per feed
            title = _clean_html(entry.get("title", ""))
            summary = _clean_html(
                entry.get("summary", entry.get("description", ""))
            )[:300]
            link = entry.get("link", feed_info["url"])
            items.append({
                "id": hashlib.md5(f"{title}{link}".encode()).hexdigest()[:12],
                "title": title,
                "summary": summary,
                "source": feed_info["source"],
                "category": feed_info["category"],
                "date": _parse_date(entry),
                "url": link,
                "isLive": True,
            })
    except Exception as e:
        print(f"[NEWS] Failed to fetch {feed_info['source']}: {e}")
    return items


def get_legal_news(force_refresh=False):
    """Return legal news items. Uses cache to avoid repeated requests."""
    now = time.time()
    if not force_refresh and _cache["data"] and (now - _cache["ts"]) < CACHE_TTL:
        return _cache["data"]

    live_items = []
    # Fetch all feeds concurrently with short timeouts
    with ThreadPoolExecutor(max_workers=5) as pool:
        futures = {pool.submit(_fetch_feed, f): f["source"] for f in FEEDS}
        for future in as_completed(futures, timeout=10):
            try:
                live_items.extend(future.result())
            except Exception as e:
                print(f"[NEWS] Feed error for {futures[future]}: {e}")

    # Sort by date descending
    live_items.sort(key=lambda x: x.get("date", ""), reverse=True)

    # Combine: live first, then static as fallback
    if live_items:
        # Deduplicate by title similarity
        seen_titles = set()
        unique = []
        for item in live_items:
            short = item["title"][:50].lower()
            if short not in seen_titles:
                seen_titles.add(short)
                unique.append(item)
        result = unique[:15] + [s for s in STATIC_NEWS[:5]]
    else:
        result = STATIC_NEWS

    _cache["data"] = result
    _cache["ts"] = now
    return result

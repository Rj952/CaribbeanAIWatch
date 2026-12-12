#!/usr/bin/env python3
"""Caribbean AI Watch - news fetcher.

Pulls AI news connected to the Caribbean from public RSS search feeds,
keeps ONLY items published in the last MAX_AGE_DAYS days, sorts them into
sectors and writes data/news.json. Standard library only.

Run:  python3 scripts/fetch_news.py
"""
import email.utils
import hashlib
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path

MAX_AGE_DAYS = 7
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "news.json"

CARIB = ('(Caribbean OR Jamaica OR Trinidad OR Barbados OR Bahamas OR Guyana OR '
         'Belize OR "Saint Lucia" OR Grenada OR Dominica OR Antigua OR "St Kitts" OR '
         'Haiti OR Suriname OR CARICOM OR OECS OR "St Vincent" OR Cayman OR Bermuda)')
AI = '("artificial intelligence" OR AI OR "generative AI" OR ChatGPT OR "machine learning")'

# Each sector = several search queries. Google News "when:7d" limits to 7 days;
# we still re-check every date below.
SECTORS = {
    "general": [f'{AI} {CARIB}', '"artificial intelligence" Jamaica', '"AI" CARICOM'],
    "education": [f'{AI} {CARIB} (education OR school OR university OR students OR teachers)',
                  '"AI" Jamaica (school OR UWI OR UTech OR education)'],
    "agriculture": [f'{AI} {CARIB} (agriculture OR farming OR farmers OR fisheries OR "food security")',
                    '(AI OR drones OR "smart farming") Caribbean farmers'],
    "health": [f'{AI} {CARIB} (health OR hospital OR medical OR doctors OR patients)',
               '"AI" (Jamaica OR Caribbean) healthcare'],
    "tourism": [f'{AI} {CARIB} (tourism OR hotel OR travel OR cruise OR visitors)',
                '"AI" Caribbean tourism'],
    "risk": [f'{CARIB} (cyberattack OR ransomware OR "data breach" OR "data protection" OR "AI regulation" OR deepfake OR "AI scam")',
             '"data protection" (Jamaica OR Caribbean OR CARICOM)'],
}

SECTOR_KEYWORDS = {
    "education": r"educat|school|universit|student|teacher|curricul|UWI|UTech|exam|CXC|learn",
    "agriculture": r"agri|farm|crop|fisher|food security|livestock|drone|irrigat",
    "health": r"health|hospital|medic|patient|doctor|nurse|clinic|disease|diagnos",
    "tourism": r"touris|hotel|resort|travel|cruise|airline|visitor|hospitality",
    "risk": r"cyber|ransomware|breach|hack|data protection|privacy|deepfake|scam|fraud|regulat|outage|surveillance",
}

# A story must mention the Caribbean somewhere to be kept.
CARIB_RE = re.compile(r"caribbean|jamaica|trinidad|tobago|barbad|bahamas|guyan|belize|saint lucia|st\.? lucia|"
                      r"grenad|dominica|antigua|barbuda|kitts|nevis|haiti|surinam|caricom|oecs|vincent|"
                      r"cayman|bermuda|montserrat|anguilla|turks and caicos|virgin islands|kingston|"
                      r"port of spain|bridgetown|nassau|georgetown|gleaner|observer|loop news|cdb\b", re.I)
AI_RE = re.compile(r"\bAI\b|artificial intelligence|machine learning|chatgpt|generative|algorithm|"
                   r"deepfake|automation|chatbot|cyber|data protection|digital", re.I)

# ---------- Global AI watch: trusted international outlets only ----------
TRUSTED = {  # Google News source name -> short label
    "BBC": "BBC", "BBC News": "BBC", "CNN": "CNN", "Reuters": "Reuters", "AP News": "AP",
    "Associated Press": "AP", "The Guardian": "The Guardian", "Financial Times": "Financial Times",
    "The New York Times": "New York Times", "The Washington Post": "Washington Post",
    "Al Jazeera": "Al Jazeera", "Al Jazeera English": "Al Jazeera", "NPR": "NPR",
    "Bloomberg": "Bloomberg", "Bloomberg.com": "Bloomberg", "The Economist": "The Economist",
}
GAI = '("artificial intelligence" OR AI OR chatbot OR "generative AI")'
# One search per outlet keeps the mix balanced (a combined search is swamped by one site).
OUTLETS = ["bbc.com", "cnn.com", "reuters.com", "apnews.com", "theguardian.com", "ft.com",
           "nytimes.com", "washingtonpost.com", "aljazeera.com", "npr.org", "bloomberg.com"]
GLOBAL_QUERIES = {o: f"{GAI} site:{o}" for o in OUTLETS}
GLOBAL_KEYWORDS = {
    "safety": r"risk|\bsafe|safety|warn|danger|deepfake|scam|fraud|cyber|hack|outage|misinformation|disinformation|weapon|bomb|threat|surveil|attack",
    "jobs": r"\bjobs?\b|worker|employ|layoff|economy|economic|invest(or|ment|ing|s)\b|bubble|market|stocks?\b|wages?|labou?r|hiring",
    "law": r"regulat|investigat|probe|antitrust|\blaws?\b|legislat|\bban\b|court|lawsuit|sue|government|policy|minister|congress|parliament|\bEU\b|copyright|treaty|summit",
    "people": r"health|hospital|doctor|patient|medic|school|student|child|teacher|educat|universit|mental",
}
GLOBAL_AI_CASE = re.compile(r"\bAI\b|\bA\.I\.")  # case-sensitive: skips "Ai Weiwei"
GLOBAL_SKIP_RE = re.compile(r"advertisement|sponsored|paid post|partner content|\bpodcast\b", re.I)
GLOBAL_AI_RE = re.compile(r"artificial intelligence|chatbot|chatgpt|openai|anthropic|gemini|copilot|machine learning|deepfake|generative|nvidia|algorithm", re.I)
PER_SOURCE_CAP = 6  # each outlet's top-ranked stories of the week
GLOBAL_MAX = 60

UA = "Mozilla/5.0 (compatible; CaribbeanAIWatch/1.0; news aggregator)"


def feed_url(q):
    return ("https://news.google.com/rss/search?" +
            urllib.parse.urlencode({"q": f"{q} when:{MAX_AGE_DAYS}d", "hl": "en-US", "gl": "US", "ceid": "US:en"}))


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read()


def clean(s):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or ""))
    return re.sub(r"\s+", " ", s).strip()


def parse(xml_bytes):
    root = ET.fromstring(xml_bytes)
    for it in root.iter("item"):
        title = clean(it.findtext("title"))
        link = (it.findtext("link") or "").strip()
        src_el = it.find("source")
        source = clean(src_el.text) if src_el is not None and src_el.text else ""
        if source and title.endswith(" - " + source):
            title = title[: -len(source) - 3].strip()
        pub = it.findtext("pubDate")
        try:
            dt = email.utils.parsedate_to_datetime(pub)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
        except Exception:
            continue
        desc = clean(it.findtext("description"))
        if desc.startswith(title):
            desc = ""
        yield {"title": title, "link": link, "source": source, "published": dt, "summary": desc[:280]}


def classify(text, default):
    hits = [s for s, rx in SECTOR_KEYWORDS.items() if re.search(rx, text, re.I)]
    if default != "general" and default not in hits:
        hits.insert(0, default)
    return hits or ["general"]


def global_news(now, cutoff, errors):
    """Top AI stories of the week from trusted international outlets."""
    items = {}
    for topic, q in GLOBAL_QUERIES.items():
        try:
            data = get(feed_url(q))
        except Exception as e:
            errors.append(f"global {topic}: {e}")
            continue
        for rank, it in enumerate(parse(data)):
            label = TRUSTED.get(it["source"])
            if not label or it["published"] < cutoff or it["published"] > now + timedelta(hours=6):
                continue
            it["title"] = re.sub(r"\s+\|\s+[^|]*\(artificial intelligence\)$|\s+\|\s+(Letters|Technology|Business)$", "", it["title"]).strip()
            if GLOBAL_SKIP_RE.search(it["title"]):
                continue
            if not (GLOBAL_AI_CASE.search(it["title"]) or GLOBAL_AI_RE.search(it["title"])):
                continue
            key = hashlib.sha1(re.sub(r"\W+", "", it["title"].lower())[:80].encode()).hexdigest()[:12]
            topics = [t for t, rx in GLOBAL_KEYWORDS.items() if re.search(rx, it["title"], re.I)] or ["tech"]
            if key in items:
                items[key]["topics"] = sorted(set(items[key]["topics"]) | set(topics))
                continue
            items[key] = {"id": key, "title": it["title"], "link": it["link"], "source": label,
                          "published": it["published"].strftime("%Y-%m-%dT%H:%M:%SZ"), "topics": topics, "_rank": rank}
        time.sleep(1.0)
    out, per = [], {}
    for x in sorted(items.values(), key=lambda x: x["_rank"]):  # Google News relevance order
        if per.get(x["source"], 0) >= PER_SOURCE_CAP:
            continue  # keep a balance of outlets
        per[x["source"]] = per.get(x["source"], 0) + 1
        out.append(x)
        if len(out) >= GLOBAL_MAX:
            break
    for x in out:
        x.pop("_rank", None)
    return sorted(out, key=lambda x: x["published"], reverse=True)


def main():
    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(days=MAX_AGE_DAYS)
    items, errors = {}, []
    for sector, queries in SECTORS.items():
        for q in queries:
            try:
                data = get(feed_url(q))
            except Exception as e:  # network problems should not kill the whole run
                errors.append(f"{sector}: {e}")
                continue
            for it in parse(data):
                if it["published"] < cutoff or it["published"] > now + timedelta(hours=6):
                    continue  # hard 7-day rule
                text = f'{it["title"]} {it["summary"]} {it["source"]}'
                if not CARIB_RE.search(text) or not AI_RE.search(text):
                    continue
                it["summary"] = ""  # Google News descriptions only repeat headlines
                key = hashlib.sha1(re.sub(r"\W+", "", it["title"].lower())[:80].encode()).hexdigest()[:12]
                sectors = classify(it["title"], sector)
                if key in items:
                    items[key]["sectors"] = sorted(set(items[key]["sectors"]) | set(sectors))
                    continue
                items[key] = {
                    "id": key, "title": it["title"], "link": it["link"], "source": it["source"],
                    "published": it["published"].strftime("%Y-%m-%dT%H:%M:%SZ"),
                    "summary": it["summary"], "sectors": sectors,
                }
            time.sleep(1.0)  # be polite to the feed

    world = global_news(now, cutoff, errors)
    out = sorted(items.values(), key=lambda x: x["published"], reverse=True)[:160]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = {"fetched_at": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "max_age_days": MAX_AGE_DAYS,
               "count": len(out), "errors": errors, "items": out,
               "global_count": len(world), "global": world}
    OUT.write_text(json.dumps(payload, indent=1, ensure_ascii=False), encoding="utf-8")
    # Also write a JS copy so the page works when opened straight from disk.
    (OUT.parent / "news.js").write_text("window.NEWS_DATA=" + json.dumps(payload, ensure_ascii=False) + ";", encoding="utf-8")
    print(f"{len(world)} global stories; {len(out)} Caribbean stories within {MAX_AGE_DAYS} days; {len(errors)} feed errors")
    if not out and not world and errors:
        sys.exit(1)


if __name__ == "__main__":
    main()

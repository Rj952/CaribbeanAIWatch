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
import urllib.error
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
TRUSTED = {  # Google News source name -> short label. Free-to-read outlets only (no paywalls).
    "BBC": "BBC", "BBC News": "BBC", "CNN": "CNN", "Reuters": "Reuters", "AP News": "AP",
    "Associated Press": "AP", "The Guardian": "The Guardian", "Al Jazeera": "Al Jazeera",
    "Al Jazeera English": "Al Jazeera", "NPR": "NPR", "NBC News": "NBC News", "CBS News": "CBS News",
    "Sky News": "Sky News", "DW": "DW", "DW.com": "DW", "Deutsche Welle": "DW",
}
GAI = '("artificial intelligence" OR AI OR chatbot OR "generative AI")'
# One search per outlet keeps the mix balanced (a combined search is swamped by one site).
OUTLETS = ["bbc.com", "cnn.com", "reuters.com", "apnews.com", "theguardian.com", "aljazeera.com",
           "npr.org", "nbcnews.com", "cbsnews.com", "news.sky.com", "dw.com"]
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

# ---------- The bright side: uplifting AI news (Jamaica, Caribbean, world) ----------
# Good Caribbean stories are published less often, so they stay up to 30 days; world stories keep the 7-day rule.
GOOD_CARIB_DAYS = 30
# Keep these searches short: the feed ignores the date limit on long ones.
GOOD_CARIB_QUERIES = (
    [f"AI Jamaica {w}" for w in ("launch", "training", "students", "innovation", "award", "farmers", "health", "tourism")] +
    [f"AI Caribbean {w}" for w in ("launch", "training", "students", "innovation", "startup", "farmers", "health", "tourism")] +
    [f'AI "{c}"' for c in ("Trinidad", "Barbados", "Guyana", "Bahamas", "Belize", "Saint Lucia", "Grenada", "Antigua", "CARICOM", "UWI")])
GOOD_GLOBAL_WORDS = ("AI helps", "AI breakthrough OR discovery", "AI scientists OR researchers")
# A headline must show a clear benefit AND carry no sign of harm, worry or dispute.
GOOD_RE = re.compile(r"\bhelp(s|ed|ing)?\b|breakthrough|\bdiscover(s|ed|y|ies|ing)?\b|\bcures?\b|\bdetect(s|ed|ion|ing)?\b|"
                     r"\bsav(es|ed|ing) (lives|time|money)|life-?saving|\bimprov(e|es|ed|ing|ement)\b|\bboost(s|ed|ing)?\b|"
                     r"empower|\baward(s|ed)?\b(?!-winning)|scholarship|innovat|milestone|\bdecipher|\bdecod(e|es|ed|ing)\b|"
                     r"\brestor(e|es|ed|ing)\b|\bunlock(s|ed|ing)?\b|\bmedical advances?\b|\bless turbulent\b|\bpromising\b", re.I)
# Caribbean progress also shows up as launches, training and partnerships.
GOOD_CARIB_RE = re.compile(GOOD_RE.pattern + r"|\blaunch(es|ed|ing)?\b|\btrain(s|ed|ing)\b|\bpartner(s|ed|ship|ships|ing)?\b|"
                           r"\bgraduat|\bcertif|\bopportunit|\bhackathon|\bwins?\b|\bwinners?\b|\bunveil|\bintroduc|"
                           r"\btransform(s|ed|ing|ation)?\b|\bupskill|\bstart-?ups?\b|\bembrac(e|es|ed|ing)\b|\bempower|\bmoderni[sz]|\bopens? (the )?doors?\b|\bspeed(s|ing)? up\b|"
                           r"\btop spot\b|\bto host\b|\bbronze\b|\bsilver medal|\bgold\b|\bbenefits\b|\bhigher-value\b|\bcompet(e|ing) with\b", re.I)
BAD_RE = re.compile(r"attack|data cent(er|re)|\bMO[Uu]s?\b|jamaica plain|exxon|\boil\b|\bcuts?\b|\bbug\b|\blittle\b|"
                    r"outpace|\bgap\b|reckless|scrutiny|demand|debate|editorial|\bstocks?\b|\bcalls? for\b|\bhuman judge?ment\b|\bhack(s|ed|er|ers|ing)?\b|breach|stolen|steal|theft|scam|fraud|deepfake|ransomware|weapon|\bbomb|missile|"
                    r"\bwar\b|warfare|military|\bdrones?\b|catastroph|outage|offline|kill|\bdead|death|\bdie[sd]?\b|suicid|\bharm|"
                    r"abus|leak|espionage|\bspy|exploit|\bwarn|risk|fear|concern|threat|danger|probe|investigat|bubble|layoff|"
                    r"job loss|job cuts?|misinformation|disinformation|backlash|crisis|peril|\banger|angry|sell-?off|tumbl|\bslides?\b|"
                    r"plunge|lawsuit|\bsue[sd]?\b|surveillance|controvers|alarm|worr|\bcurbs?\b|\bbans?\b|arrest|\bcharge[sd]\b|"
                    r"accus|alleg|apolog|\bslur\b|\bhalt|oppos|protest|critic|\bcosts? of\b|human cost|strain|disrupt|replac|"
                    r"\blos(e|es|ing|s|t)\b|\bfail|struggl|cheat|fake|\bcrime|criminal|police|sextort|groom|bias|racis|porn|"
                    r"nightmare|dystop|\brogue\b|dumb|stupid|\bstalls?\b|reject|refus|sceptic|skeptic|doubt|\bvulnerab|"
                    r"\bshould we\b|\burge[sd]?\b|\bshop(ping)?\b|class action|pollut|what to consider|\bbut\b|trump|\?\s*$", re.I)
JAMAICA_RE = re.compile(r"jamaica|kingston|montego bay|\bUWI,? Mona\b|\bUTech\b|HEART/NSTA", re.I)
# The headline itself must name a Caribbean place or institution (Caribbean papers also reprint foreign stories).
CARIB_PLACE_RE = re.compile(r"caribbean|jamaica|trinidad|tobago|barbad|bahamas|bahamian|guyan|belize|\bst\.? lucia|saint lucia|"
                            r"grenad|\bdominica\b|antigua|barbuda|kitts|nevis|haiti|surinam|caricom|\boecs\b|"
                            r"st\.? vincent|saint vincent|cayman|bermuda|montserrat|anguilla|turks and caicos|\bUWI\b|\bUTech\b|"
                            r"\bCXC\b|\bCHTA\b|\bGWI\b|ABI Insurance|Southex|Tech Beach|HEART/NSTA", re.I)
# Government information services only publish local stories, so their name is enough.
CARIB_GOV_RE = re.compile(r"Jamaica Information Service|\bJIS\b|Guyana Department of Public Information", re.I)
AI_STRICT_RE = re.compile(GLOBAL_AI_CASE.pattern + r"|[Aa]rtificial [Ii]ntelligence|ChatGPT|[Mm]achine [Ll]earning|[Cc]hatbot|[Gg]enerative")
GOOD_THEMES = [  # first match wins
    ("health", r"health|hospital|medic|patient|doctor|nurse|clinic|disease|cancer|diagnos|drug|vaccine|surgery|stroke|dementia|heart (attack|disease)"),
    ("learning", r"educat|school|universit|student|teacher|train|scholarship|\bUWI\b|UTech|literacy|graduat|upskill|certif"),
    ("nature", r"farm|agri|crop|fish|climate|weather|hurricane|storm|flood|ocean|coral|wildlife|species|animal|whale|energy|forest"),
    ("science", r"scien|research|discover|planet|astronom|telescope|\bspace\b|ancient|archaeolog|physic|math|decipher|decod"),
    ("work", r"business|entrepreneur|start-?up|invest|jobs?\b|worker|econom|bank|touris|hotel|trade|industry|partner"),
]
GOOD_CARIB_MAX, GOOD_WORLD_MAX, GOOD_WORLD_CAP = 30, 24, 4

UA = "Mozilla/5.0 (compatible; CaribbeanAIWatch/1.0; news aggregator)"


def feed_url(q, days=MAX_AGE_DAYS):
    return ("https://news.google.com/rss/search?" +
            urllib.parse.urlencode({"q": f"{q} when:{days}d", "hl": "en-US", "gl": "US", "ceid": "US:en"}))


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in (1, 2):
        try:
            with urllib.request.urlopen(req, timeout=25) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 2:
                raise
            time.sleep(20)  # the feed asked us to slow down: wait once, then try again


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


def is_good(title, caribbean=False):
    """True when a headline shows a clear benefit and no sign of harm, worry or dispute."""
    return bool((GOOD_CARIB_RE if caribbean else GOOD_RE).search(title)) and not BAD_RE.search(title)


def good_theme(title):
    return next((t for t, rx in GOOD_THEMES if re.search(rx, title, re.I)), "progress")


def good_news(now, cutoff, errors, caribbean_items, world_items):
    """Uplifting AI stories of the week. Uses its own searches plus the stories already collected."""
    def title_key(t):
        return hashlib.sha1(re.sub(r"\W+", "", t.lower())[:80].encode()).hexdigest()[:12]

    found = {}

    def add(title, link, source, published, scope):
        found.setdefault(title_key(title), {"id": title_key(title), "title": title, "link": link, "source": source,
                                            "published": published, "scope": scope, "theme": good_theme(title)})

    def carib(title, link, source, published):
        if not AI_STRICT_RE.search(title) or not is_good(title, caribbean=True):
            return
        if not (CARIB_PLACE_RE.search(title) or CARIB_GOV_RE.search(source)):
            return
        jamaican = JAMAICA_RE.search(title) or (JAMAICA_RE.search(source) and CARIB_GOV_RE.search(source))
        add(title, link, source, published, "jamaica" if jamaican else "caribbean")

    def world(title, link, label, published):
        if AI_STRICT_RE.search(title) and not GLOBAL_SKIP_RE.search(title) and is_good(title):
            add(title, link, label, published, "world")

    for x in caribbean_items:
        carib(x["title"], x["link"], x["source"], x["published"])
    for x in world_items:
        world(x["title"], x["link"], x["source"], x["published"])
    jobs = [("c", q) for q in GOOD_CARIB_QUERIES] + [("w", f"{w} site:{o}") for o in OUTLETS for w in GOOD_GLOBAL_WORDS]
    for kind, q in jobs:
        try:
            days = GOOD_CARIB_DAYS if kind == "c" else MAX_AGE_DAYS
            data = list(parse(get(feed_url(q, days))))
        except Exception as e:
            errors.append(f"good news: {e}")
            continue
        for it in data:
            if it["published"] < now - timedelta(days=days) or it["published"] > now + timedelta(hours=6):
                continue  # hard age rule
            stamp = it["published"].strftime("%Y-%m-%dT%H:%M:%SZ")
            if kind == "c":
                carib(it["title"], it["link"], it["source"], stamp)
            elif TRUSTED.get(it["source"]):
                world(it["title"], it["link"], TRUSTED[it["source"]], stamp)
        time.sleep(1.0)
    out, per, n = [], {}, {"near": 0, "world": 0}
    for x in sorted(found.values(), key=lambda x: x["published"], reverse=True):
        if x["scope"] == "world":
            if n["world"] >= GOOD_WORLD_MAX or per.get(x["source"], 0) >= GOOD_WORLD_CAP:
                continue
            per[x["source"]] = per.get(x["source"], 0) + 1
            n["world"] += 1
        else:
            if n["near"] >= GOOD_CARIB_MAX:
                continue
            n["near"] += 1
        out.append(x)
    return out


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
    good = good_news(now, cutoff, errors, items.values(), world)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = {"fetched_at": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "max_age_days": MAX_AGE_DAYS,
               "count": len(out), "errors": errors, "items": out,
               "global_count": len(world), "global": world,
               "good_count": len(good), "good": good}
    OUT.write_text(json.dumps(payload, indent=1, ensure_ascii=False), encoding="utf-8")
    # Also write a JS copy so the page works when opened straight from disk.
    (OUT.parent / "news.js").write_text("window.NEWS_DATA=" + json.dumps(payload, ensure_ascii=False) + ";", encoding="utf-8")
    print(f"{len(good)} uplifting stories; {len(world)} global stories; {len(out)} Caribbean stories within {MAX_AGE_DAYS} days; {len(errors)} feed errors")
    if not out and not world and errors:
        sys.exit(1)


if __name__ == "__main__":
    main()

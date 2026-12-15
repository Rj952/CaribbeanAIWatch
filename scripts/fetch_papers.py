#!/usr/bin/env python3
"""Open Research Library: free-to-read papers on AI and the Caribbean.

Pulls open-access works from OpenAlex (a free, open index of scholarly
papers), keeps only those whose title or abstract mentions BOTH an AI term
and a Caribbean place, sorts them into topics, and writes:
  data/papers.json  (for fetch)
  data/papers.js    (window.PAPERS = ..., works when opened from disk)

Standard library only. Runs weekly from .github/workflows/update-papers.yml.
"""
import json, re, sys, time, urllib.parse, urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_JSON = ROOT / "data" / "papers.json"
OUT_JS = ROOT / "data" / "papers.js"
MAX_ITEMS = 300
SINCE = "2019-01-01"

AI_Q = '("artificial intelligence" OR "machine learning" OR "generative AI" OR ChatGPT OR "large language model" OR "deep learning" OR "deepfake" OR "algorithmic")'
PLACES = ["Caribbean", "CARICOM", "Jamaica", "Jamaican", "Barbados", "Trinidad", "Tobago", "Guyana", "Guyanese",
          "Bahamas", "Bahamian", "Belize", "Haiti", "Haitian", "Dominican Republic", "Saint Lucia", "St Lucia",
          "Grenada", "Antigua", "Suriname", "Saint Vincent", "Saint Kitts", "Dominica", "Montserrat", "Anguilla",
          "Cayman", "Bermuda", "Turks and Caicos", "Puerto Rico", "Cuba", "West Indies", "OECS",
          "small island developing"]
PLACE_Q = "(" + " OR ".join(f'"{p}"' if " " in p else p for p in PLACES if p not in ("Jamaican", "Guyanese", "Bahamian", "Haitian")) + ")"

AI_RE = re.compile(r"\b(artificial intelligence|machine learning|generative ai|chatgpt|large language models?|llms?|deep learning|neural networks?|deepfakes?|ai|inteligencia artificial|ia)\b", re.I)
PLACE_RE = re.compile(r"\b(" + "|".join(re.escape(p) for p in PLACES) + r")\b")  # proper nouns: case matters
# A paper that only names the big region in passing is weaker than one about a country.
COUNTRY_RE = re.compile(r"\b(Jamaica|Barbados|Trinidad|Tobago|Guyana|Bahamas|Belize|Haiti|Saint Lucia|St Lucia|Grenada|Antigua|Suriname|Saint Vincent|Saint Kitts|Dominica|Cayman|CARICOM|OECS|West Indies|Caribbean)\b", re.I)
SKIP_TITLE = re.compile(r"\b(dark matter|galaxy|cluster A\d|gold mining footprints|codebook|earthquake|seismic|plate boundary|virion|technical report)\b", re.I)

TOPICS = [
    ("education", "Education", r"educat|school|student|teach|learn(ing|er)s?\b|universit|curricul|classroom|literacy|academic"),
    ("health", "Health", r"health|medic|clinic|patient|disease|hospital|nurs|diagnos|covid|mental|pregnan"),
    ("economy", "Jobs and economy", r"econom|job|labou?r|employ|work(force|er)|business|financ|bank|fintech|tourism|trade|market|entrepreneur|outsourc"),
    ("governance", "Law and governance", r"govern|policy|polic(y|ies)|regulat|law|legal|ethic|rights|democra|election|public sector|sovereign|privacy|data protection"),
    ("climate", "Climate and environment", r"climat|hurricane|disaster|flood|environment|ocean|coastal|sargassum|agricultur|energy|weather|coral|fisher"),
    ("culture", "Language and culture", r"language|creole|patois|kreyol|culture|cultural|music|media|religio|gender|bias|heritage"),
    ("security", "Security and crime", r"secur|cyber|crime|fraud|deepfake|disinformation|misinformation|scam|surveillance|military"),
]
SKIP_SOURCE = re.compile(r"zenodo|figshare|researchgate|osf|preprints\.org|ssrn|social science research network|research square|authorea|qeios|scienceopen", re.I)
KEEP_TYPES = {"article", "review", "preprint", "book-chapter", "book", "report", "dissertation"}


def get(params):
    url = "https://api.openalex.org/works?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": "CaribbeanAIWatch/1.0 (open research library)"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception as e:  # network hiccup: back off and retry
            print("retry", attempt, e, file=sys.stderr)
            time.sleep(3 * (attempt + 1))
    return None


def abstract(inv):
    if not inv:
        return ""
    pos = {}
    for word, idxs in inv.items():
        for i in idxs:
            pos[i] = word
    return " ".join(pos[i] for i in sorted(pos))


def clip(text, n=320):
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= n:
        return text
    cut = text[:n].rsplit(" ", 1)[0]
    return cut.rstrip(",;:") + "…"


def main():
    flt = f"title_and_abstract.search:{AI_Q} AND {PLACE_Q},is_oa:true,from_publication_date:{SINCE}"
    sel = "id,doi,title,publication_date,publication_year,type,open_access,primary_location,best_oa_location,authorships,cited_by_count,abstract_inverted_index,language"
    seen, items, pages = set(), [], 0
    # Two passes: the most-cited work (quality), then the newest (currency).
    # Boolean searches are limited to one a second without a key, so pause between calls.
    plan = [("cited_by_count:desc", 1), ("cited_by_count:desc", 2), ("cited_by_count:desc", 3),
            ("publication_date:desc", 1), ("publication_date:desc", 2)]
    for sort, page in plan:
        time.sleep(2.5)
        d = get({"filter": flt, "per-page": 200, "page": page, "select": sel, "sort": sort})
        if not d:
            continue
        pages += 1
        for w in d.get("results", []):
            title = re.sub(r"<[^>]+>", "", w.get("title") or "").strip()
            if not title or w.get("type") not in KEEP_TYPES or SKIP_TITLE.search(title):
                continue
            src = ((w.get("primary_location") or {}).get("source") or {}).get("display_name") or ""
            if not src or SKIP_SOURCE.search(src):
                continue
            key = re.sub(r"\W+", "", title.lower())[:80]
            if key in seen:
                continue
            ab = abstract(w.get("abstract_inverted_index"))
            # Must really be about AI AND about the region, not a passing mention.
            ai_ok = AI_RE.search(title) or len(AI_RE.findall(ab)) >= 3
            pl_ok = PLACE_RE.search(title) or len(PLACE_RE.findall(ab)) >= 2
            if not (ai_ok and pl_ok) or len(ab) < 200:
                continue
            text = f"{title} {ab}"
            oa = w.get("open_access") or {}
            link = oa.get("oa_url") or ((w.get("best_oa_location") or {}).get("landing_page_url")) or w.get("doi")
            if not link:
                continue
            seen.add(key)
            authors = [a["author"]["display_name"] for a in (w.get("authorships") or []) if a.get("author")]
            auth = ", ".join(authors[:3]) + (" et al." if len(authors) > 3 else "")
            ttext = re.sub(r"(machine|deep|reinforcement|federated|transfer) learning|learning model", " ", text, flags=re.I)
            hits = sorted(((len(re.findall(rx, ttext, re.I)), k) for k, _, rx in TOPICS), reverse=True)
            topics = [k for n, k in hits if n >= 2][:2] or ["general"]
            specific = bool(COUNTRY_RE.search(title)) or len(COUNTRY_RE.findall(ab)) >= 2
            items.append({
                "title": title, "authors": auth, "year": w.get("publication_year"),
                "date": w.get("publication_date"), "source": src, "type": w.get("type"),
                "url": link, "doi": w.get("doi") or "", "cites": w.get("cited_by_count") or 0,
                "summary": clip(ab), "topics": topics, "focus": specific,
                "lang": w.get("language") or "",
            })

    # Caribbean-focused work first, then newest, then most cited.
    items.sort(key=lambda x: (not x["focus"], -(x["year"] or 0), -x["cites"]))
    items = items[:MAX_ITEMS]
    out = {
        "updated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
        "source": "OpenAlex (openalex.org), open-access works only",
        "topics": [{"id": k, "label": l} for k, l, _ in TOPICS] + [{"id": "general", "label": "General"}],
        "items": items,
    }
    if len(items) < 20:
        print(f"Only {len(items)} papers found; keeping the previous file.", file=sys.stderr)
        return 0
    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    OUT_JS.write_text("window.PAPERS = " + json.dumps(out, ensure_ascii=False) + ";\n", encoding="utf-8")
    print(f"Wrote {len(items)} papers ({sum(i['focus'] for i in items)} Caribbean-focused) from {pages} pages.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

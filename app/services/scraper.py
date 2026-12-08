"""
SkillSync — Job Scraper Pipeline
=================================
Sources
-------
1. RemoteOK        — tech remote jobs (RSS/JSON)
2. We Work Remotely — remote jobs (RSS)
3. Jobicy           — remote jobs RSS
4. Broad seed jobs  — wide category coverage for ATS testing
   (Python Dev, Frontend, QA, Tester, Data Analyst, DevOps, etc.)

Requirements (add to requirements.txt)
---------------------------------------
    feedparser==6.0.11
    httpx==0.27.0
"""

import asyncio
import hashlib
import html
import re
from datetime import datetime, timezone

import httpx
import feedparser
from pymongo import UpdateOne

from app.database import jobs_collection


# ---------------------------------------------------------------------------
# Feed registry — only feeds confirmed working
# ---------------------------------------------------------------------------

RSS_FEEDS = [
    {
        "name": "RemoteOK",
        "url": "https://remoteok.com/remote-jobs.rss",
        "type": "rss",
        "source_tag": "RemoteOK RSS",
    },
    {
        "name": "We Work Remotely – Programming",
        "url": "https://weworkremotely.com/categories/remote-programming-jobs.rss",
        "type": "rss",
        "source_tag": "We Work Remotely RSS",
    },
    {
        "name": "We Work Remotely – DevOps / SysAdmin",
        "url": "https://weworkremotely.com/categories/remote-devops-sysadmin-jobs.rss",
        "type": "rss",
        "source_tag": "We Work Remotely RSS",
    },
    {
        "name": "Jobicy – Remote Tech",
        "url": "https://jobicy.com/?feed=job_feed&job_types=full-time&job_categories=engineering",
        "type": "rss",
        "source_tag": "Jobicy RSS",
    },
]

# ---------------------------------------------------------------------------
# Broad seed jobs — guaranteed variety for ATS matching
# ---------------------------------------------------------------------------

SEED_JOBS = [
    # ── Python / Backend ───────────────────────────────────────────────────
    {
        "title": "Python Developer",
        "company": "TechCorp India",
        "description": (
            "We are looking for a Python Developer with strong experience in Django or FastAPI. "
            "Must have knowledge of REST APIs, PostgreSQL or MongoDB, and Git. "
            "Experience with Docker and CI/CD pipelines is a plus. "
            "Responsibilities include building scalable backend services and writing unit tests."
        ),
        "location": "Remote, India",
        "url": None,
        "source": "Seed Jobs",
    },
    {
        "title": "Senior Python Backend Engineer",
        "company": "Bangalore Fintech Pvt Ltd",
        "description": (
            "Senior backend role requiring 4+ years of Python experience. "
            "Strong knowledge of async programming, microservices, Redis, and Celery. "
            "Experience with AWS or GCP required. Must be comfortable with code reviews and mentoring juniors."
        ),
        "location": "Bengaluru, India",
        "url": None,
        "source": "Seed Jobs",
    },
    # ── Frontend ───────────────────────────────────────────────────────────
    {
        "title": "Frontend Developer (React)",
        "company": "StartupHub Delhi",
        "description": (
            "Looking for a Frontend Developer proficient in React.js, JavaScript (ES6+), HTML5, and CSS3. "
            "Experience with Tailwind CSS, Redux, and REST API integration required. "
            "Familiarity with Vite or Webpack and version control using Git is expected."
        ),
        "location": "New Delhi, India",
        "url": None,
        "source": "Seed Jobs",
    },
    {
        "title": "UI Engineer (Vue.js / React)",
        "company": "DesignWave Solutions",
        "description": (
            "We need a UI Engineer with deep knowledge of component-based frameworks. "
            "Candidates must know React or Vue.js, TypeScript, responsive design, and accessibility standards. "
            "Experience with Figma handoff and animation libraries is a bonus."
        ),
        "location": "Remote, India",
        "url": None,
        "source": "Seed Jobs",
    },
    # ── QA / Testing ───────────────────────────────────────────────────────
    {
        "title": "QA Engineer",
        "company": "QualityFirst Technologies",
        "description": (
            "Hiring a QA Engineer to design and execute test plans for web and mobile applications. "
            "Experience with manual testing, bug tracking tools like JIRA, and test case management required. "
            "Knowledge of Agile/Scrum methodology and basic SQL for data validation preferred."
        ),
        "location": "Hyderabad, India",
        "url": None,
        "source": "Seed Jobs",
    },
    {
        "title": "Automation Test Engineer (Selenium / Cypress)",
        "company": "AutoTest Labs",
        "description": (
            "Looking for an Automation Tester with hands-on experience in Selenium WebDriver or Cypress. "
            "Must know Python or Java for scripting, TestNG or pytest frameworks, and CI integration. "
            "API testing using Postman or RestAssured is required."
        ),
        "location": "Pune, India",
        "url": None,
        "source": "Seed Jobs",
    },
    {
        "title": "Software Tester (Manual)",
        "company": "Infosys Digital",
        "description": (
            "Manual Software Tester needed for a large-scale enterprise project. "
            "Responsibilities include functional testing, regression testing, and writing detailed test reports. "
            "Familiarity with SDLC, STLC, and defect life cycle required."
        ),
        "location": "Chennai, India",
        "url": None,
        "source": "Seed Jobs",
    },
    # ── Data / Analytics ───────────────────────────────────────────────────
    {
        "title": "Data Analyst",
        "company": "InsightMetrics Pvt Ltd",
        "description": (
            "Data Analyst role requiring proficiency in SQL, Excel, and Python (pandas, numpy). "
            "Experience with Power BI or Tableau for dashboards. "
            "Must be comfortable with data cleaning, statistical analysis, and presenting insights to stakeholders."
        ),
        "location": "Mumbai, India",
        "url": None,
        "source": "Seed Jobs",
    },
    {
        "title": "Data Scientist",
        "company": "ML Ventures India",
        "description": (
            "Seeking a Data Scientist with experience in machine learning, scikit-learn, and TensorFlow or PyTorch. "
            "Must know Python, Jupyter notebooks, and have experience with NLP or computer vision projects. "
            "Strong statistics background required."
        ),
        "location": "Remote, India",
        "url": None,
        "source": "Seed Jobs",
    },
    # ── DevOps / Cloud ─────────────────────────────────────────────────────
    {
        "title": "DevOps Engineer",
        "company": "CloudOps India",
        "description": (
            "DevOps Engineer needed with experience in Docker, Kubernetes, and CI/CD pipelines (Jenkins or GitHub Actions). "
            "Must know AWS or Azure, Linux administration, and infrastructure-as-code tools like Terraform or Ansible. "
            "Monitoring with Prometheus or Grafana is a plus."
        ),
        "location": "Remote, India",
        "url": None,
        "source": "Seed Jobs",
    },
    # ── Full Stack ─────────────────────────────────────────────────────────
    {
        "title": "Full Stack Developer (Node.js + React)",
        "company": "GrowthStack Technologies",
        "description": (
            "Full Stack Developer with strong skills in Node.js (Express), React.js, and MongoDB or PostgreSQL. "
            "Must understand REST and GraphQL APIs, authentication (JWT/OAuth), and deployment on cloud platforms. "
            "TypeScript experience preferred."
        ),
        "location": "Bengaluru, India",
        "url": None,
        "source": "Seed Jobs",
    },
    {
        "title": "MERN Stack Developer",
        "company": "WebForge Solutions",
        "description": (
            "Looking for a MERN Stack Developer (MongoDB, Express, React, Node.js). "
            "Must have experience building production-grade SPAs, RESTful APIs, and working with Git workflows. "
            "Agile team environment — good communication skills required."
        ),
        "location": "Remote, India",
        "url": None,
        "source": "Seed Jobs",
    },
    # ── Mobile ─────────────────────────────────────────────────────────────
    {
        "title": "Android Developer (Kotlin)",
        "company": "MobileFirst India",
        "description": (
            "Android Developer needed with strong Kotlin skills and experience with Jetpack Compose or XML layouts. "
            "Must know MVVM architecture, Room DB, Retrofit, and publishing apps to the Play Store. "
            "Familiarity with Firebase is a plus."
        ),
        "location": "Hyderabad, India",
        "url": None,
        "source": "Seed Jobs",
    },
    # ── Java / Spring ──────────────────────────────────────────────────────
    {
        "title": "Java Backend Developer (Spring Boot)",
        "company": "Enterprise Solutions Ltd",
        "description": (
            "Java Developer with 2+ years of Spring Boot experience required. "
            "Must know microservices architecture, Hibernate/JPA, REST APIs, and MySQL. "
            "Experience with message queues (Kafka or RabbitMQ) is highly desirable."
        ),
        "location": "Noida, India",
        "url": None,
        "source": "Seed Jobs",
    },
    # ── Cybersecurity ──────────────────────────────────────────────────────
    {
        "title": "Cybersecurity Analyst",
        "company": "SecureNet India",
        "description": (
            "Cybersecurity Analyst to monitor, detect, and respond to security incidents. "
            "Must have knowledge of SIEM tools, network security, vulnerability assessment, and OWASP top 10. "
            "CEH or CompTIA Security+ certification preferred."
        ),
        "location": "Remote, India",
        "url": None,
        "source": "Seed Jobs",
    },
    # ── Product / Business Analyst ─────────────────────────────────────────
    {
        "title": "Business Analyst",
        "company": "Consulting Partners India",
        "description": (
            "Business Analyst with experience gathering requirements, writing BRDs/FRDs, and working with stakeholders. "
            "Must know tools like JIRA, Confluence, and have strong SQL skills. "
            "Agile project experience is preferred."
        ),
        "location": "Mumbai, India",
        "url": None,
        "source": "Seed Jobs",
    },
]


# ---------------------------------------------------------------------------
# Utilities
# ---------------------------------------------------------------------------

def _generate_job_id(title: str, company: str) -> str:
    raw = f"{title.lower().strip()}::{company.lower().strip()}"
    return hashlib.md5(raw.encode()).hexdigest()


def _clean_html(raw: str) -> str:
    if not raw:
        return ""
    no_tags = re.sub(r"<[^>]+>", " ", raw)
    decoded = html.unescape(no_tags)
    return re.sub(r"\s+", " ", decoded).strip()[:3000]


def _extract_company_from_entry(entry: feedparser.FeedParserDict, feed_name: str) -> str:
    if hasattr(entry, "author") and entry.author:
        return entry.author.strip()
    title = getattr(entry, "title", "")
    if " at " in title:
        return title.split(" at ")[-1].strip()
    if ": " in title:
        return title.split(": ")[0].strip()
    return feed_name


def _extract_location(entry: feedparser.FeedParserDict) -> str:
    for attr in ("location", "where", "georss_point"):
        val = getattr(entry, attr, None)
        if val:
            return str(val).strip()
    return "Remote"


# ---------------------------------------------------------------------------
# Per-source fetchers
# ---------------------------------------------------------------------------

async def _fetch_rss_feed(feed_cfg: dict, client: httpx.AsyncClient) -> list[dict]:
    jobs: list[dict] = []
    name = feed_cfg["name"]
    url = feed_cfg["url"]
    source_tag = feed_cfg["source_tag"]

    try:
        response = await client.get(url, timeout=15)
        response.raise_for_status()
        parsed = await asyncio.to_thread(feedparser.parse, response.text)

        if parsed.bozo and not parsed.entries:
            print(f"⚠️  [SCRAPER] {name}: malformed feed — {parsed.bozo_exception}")
            return []

        for entry in parsed.entries:
            title = _clean_html(getattr(entry, "title", "")).strip()
            if not title:
                continue

            company = _extract_company_from_entry(entry, name)
            description = _clean_html(
                getattr(entry, "summary", "")
                or getattr(entry, "content", [{}])[0].get("value", "")
            )
            location = _extract_location(entry)
            url_link = getattr(entry, "link", None)

            jobs.append({
                "title": title,
                "company": company,
                "description": description or title,
                "location": location,
                "url": url_link,
                "source": source_tag,
            })

        print(f"📡 [SCRAPER] {name}: fetched {len(jobs)} entries.")

    except httpx.TimeoutException:
        print(f"⏰ [SCRAPER] {name}: request timed out — skipping.")
    except httpx.HTTPStatusError as exc:
        print(f"🚫 [SCRAPER] {name}: HTTP {exc.response.status_code} — skipping.")
    except Exception as exc:
        print(f"❌ [SCRAPER] {name}: unexpected error — {exc}")

    return jobs


# ---------------------------------------------------------------------------
# MongoDB upsert — returns list of newly inserted job dicts
# ---------------------------------------------------------------------------

async def _upsert_jobs(raw_jobs: list[dict]) -> list[dict]:
    """
    Bulk-upserts all jobs in a single MongoDB round-trip.
    Returns only newly inserted job dicts so notifications email users.
    """
    if not raw_jobs:
        return []

    now = datetime.now(timezone.utc)
    deduped: dict[str, dict] = {}
    for item in raw_jobs:
        job_id = _generate_job_id(item["title"], item["company"])
        deduped.setdefault(job_id, item)

    existing_ids = set(await jobs_collection.distinct("job_id", {"job_id": {"$in": list(deduped.keys())}}))

    operations = []
    new_jobs = []
    for job_id, item in deduped.items():
        if job_id not in existing_ids:
            new_jobs.append(item)
        operations.append(
            UpdateOne(
                {"job_id": job_id},
                {
                    "$setOnInsert": {
                        "job_id": job_id,
                        "title": item["title"],
                        "company": item["company"],
                        "description": item["description"],
                        "location": item.get("location", "Remote"),
                        "url": item.get("url"),
                        "source": item.get("source", "RSS Feed"),
                        "scraped_at": now,
                    }
                },
                upsert=True,
            )
        )

    if operations:
        await jobs_collection.bulk_write(operations, ordered=False)

    return new_jobs


# ---------------------------------------------------------------------------
# Main pipeline (called by APScheduler + main.py)
# ---------------------------------------------------------------------------

async def run_automated_job_scraper_pipeline() -> list[dict]:
    """
    Fetches RSS feeds + seed jobs, upserts into MongoDB.
    Returns list of newly ingested job dicts for downstream notifications.
    """
    start = datetime.now(timezone.utc)
    print(f"\n🔄 [SCRAPER] Pipeline started at {start.isoformat()}")

    all_jobs: list[dict] = []

    # Fetch RSS feeds
    async with httpx.AsyncClient(
        headers={"User-Agent": "SkillSync-Bot/1.0 (job aggregator)"},
        follow_redirects=True,
    ) as client:
        for feed_cfg in RSS_FEEDS:
            jobs = await _fetch_rss_feed(feed_cfg, client)
            all_jobs.extend(jobs)

    # Always include seed jobs (idempotent — no duplicates via upsert)
    all_jobs.extend(SEED_JOBS)
    print(f"🌱 [SCRAPER] Added {len(SEED_JOBS)} seed job categories.")
    print(f"📦 [SCRAPER] Total raw entries collected: {len(all_jobs)}")

    new_jobs = await _upsert_jobs(all_jobs)
    elapsed = (datetime.now(timezone.utc) - start).total_seconds()

    if new_jobs:
        print(f"✅ [SCRAPER] Ingested {len(new_jobs)} new job(s) in {elapsed:.1f}s.")
    else:
        print(f"ℹ️  [SCRAPER] No new jobs — all entries already in DB. ({elapsed:.1f}s)")

    return new_jobs
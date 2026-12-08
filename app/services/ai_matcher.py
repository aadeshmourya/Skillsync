from functools import lru_cache
import os
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

KEYWORDS = {
    "python", "fastapi", "django", "flask", "react", "nextjs", "javascript", "typescript",
    "node", "nodejs", "express", "mongodb", "sql", "postgresql", "mysql", "redis", "celery",
    "aws", "gcp", "azure", "docker", "kubernetes", "terraform", "linux", "ci", "cd",
    "frontend", "backend", "fullstack", "devops", "qa", "testing", "selenium", "cypress",
    "playwright", "java", "spring", "go", "golang", "rust", "git", "rest", "api", "graphql",
    "tailwind", "html", "css", "pandas", "numpy", "pytorch", "tensorflow", "nlp", "ml",
    "blockchain", "solidity", "web3", "iot", "microservices",
}


@lru_cache(maxsize=1)
def _get_model():
    if os.getenv("LIGHTWEIGHT_MATCHER", "").lower() in {"1", "true", "yes"}:
        return None
    try:
        from sentence_transformers import SentenceTransformer

        print("🧠 [AI] Loading all-MiniLM-L6-v2 model...")
        return SentenceTransformer("all-MiniLM-L6-v2")
    except Exception:
        print("⚡ [AI] Using lightweight scikit-learn TF-IDF + skill matcher.")
        return None


def _extract_keywords(text: str) -> set[str]:
    text = text.lower()
    words = re.findall(r"\b\w+\b", text)
    return {w for w in words if w in KEYWORDS}


def _compute_tfidf_scores(resume_text: str, job_descriptions: list[str]) -> list[float]:
    """Lightweight fallback similarity using word/bigram TF-IDF + skill overlap."""
    vectorizer = TfidfVectorizer(ngram_range=(1, 2), stop_words="english", max_features=8000)
    matrix = vectorizer.fit_transform([resume_text, *job_descriptions])
    sims = cosine_similarity(matrix[0:1], matrix[1:])[0]

    resume_kw = _extract_keywords(resume_text)
    scores = []
    for desc, sim in zip(job_descriptions, sims):
        job_kw = _extract_keywords(desc)
        scaled_tfidf = min(1.0, float(sim) * 2.0)
        if job_kw:
            skill_ratio = len(resume_kw & job_kw) / len(job_kw)
            combined = 0.50 * scaled_tfidf + 0.50 * skill_ratio
        else:
            combined = scaled_tfidf
        scores.append(round(min(98.0, combined * 100), 1))
    return scores


def _build_feedback(score: float, matched: set[str], missing: set[str], resume_kw: set[str]) -> str:
    missing_list = sorted(missing)
    resume_list = sorted(resume_kw)

    if score >= 85:
        return "Excellent match! You are a very strong candidate for this role."
    if score >= 72:
        return f"Good match. You align well with {len(matched)} key requirements."
    if score >= 55:
        if missing_list:
            return f"Moderate match. Consider strengthening your resume with: {', '.join(missing_list[:5])}."
        return "Moderate match. Tailoring your project descriptions to mirror the job posting can boost your score."
    if score >= 40:
        if missing_list:
            return f"Fair match but noticeable gaps. This role may require upskilling in {', '.join(missing_list[:4])}."
        return "Fair match with noticeable gaps. Aligning your experience more closely with the job description could help."

    parts = ["Low match. This role appears significantly outside your current profile."]
    if resume_list and missing_list:
        parts.append(
            f"Consider focusing on roles that better match your skills in {', '.join(resume_list[:4])} "
            f"or work on gaining experience with {', '.join(missing_list[:4])}."
        )
    elif resume_list:
        parts.append(f"Consider focusing on roles that better match your skills in {', '.join(resume_list[:4])}.")
    elif missing_list:
        parts.append(f"Consider gaining experience with {', '.join(missing_list[:4])}.")
    return " ".join(parts)


def analyze_resume_against_jd(resume_text: str, job_description: str) -> dict:
    """Returns ATS score, feedback, and matched/missing skill keywords."""
    if not resume_text.strip() or not job_description.strip():
        return {
            "score": 0.0,
            "feedback": "Resume or job description is missing.",
            "matched_skills": [],
            "missing_skills": [],
        }

    model = _get_model()
    if model is not None:
        embeddings = model.encode([resume_text, job_description])
        similarity = cosine_similarity(embeddings[0].reshape(1, -1), embeddings[1].reshape(1, -1))[0][0]
        score = round(float(similarity) * 100, 1)
    else:
        score = _compute_tfidf_scores(resume_text, [job_description])[0]

    resume_kw = _extract_keywords(resume_text)
    job_kw = _extract_keywords(job_description)
    matched = resume_kw & job_kw
    missing = job_kw - resume_kw

    return {
        "score": score,
        "feedback": _build_feedback(score, matched, missing, resume_kw),
        "matched_skills": sorted(matched),
        "missing_skills": sorted(missing),
    }


def calculate_match_score(resume_text: str, job_description: str):
    """Backward-compatible wrapper returning (score, feedback)."""
    analysis = analyze_resume_against_jd(resume_text, job_description)
    return analysis["score"], analysis["feedback"]


def rank_jobs_for_resume(resume_text: str, jobs: list[dict], limit: int = 12) -> list[dict]:
    """Batch-scores jobs against the active resume and returns top matches sorted descending."""
    if not resume_text.strip() or not jobs:
        return []

    valid_jobs = [j for j in jobs if (j.get("description") or "").strip()]
    if not valid_jobs:
        return []

    job_descs = [j["description"] for j in valid_jobs]
    model = _get_model()
    if model is not None:
        resume_emb = model.encode([resume_text])
        job_embs = model.encode(job_descs, batch_size=64, show_progress_bar=False)
        similarities = cosine_similarity(resume_emb, job_embs)[0]
        scores = [round(float(sim) * 100, 1) for sim in similarities]
    else:
        scores = _compute_tfidf_scores(resume_text, job_descs)

    resume_kw = _extract_keywords(resume_text)
    ranked = []
    for job, score in zip(valid_jobs, scores):
        job_kw = _extract_keywords(job["description"])
        matched = resume_kw & job_kw
        missing = job_kw - resume_kw
        ranked.append({
            "job_id": job["job_id"],
            "job_title": job.get("title", "Untitled Role"),
            "company": job.get("company", "Unknown"),
            "location": job.get("location", "Remote"),
            "source": job.get("source", "Job Board"),
            "url": job.get("url"),
            "ats_score": score,
            "feedback": _build_feedback(score, matched, missing, resume_kw),
            "matched_skills": sorted(matched),
            "missing_skills": sorted(missing),
        })

    ranked.sort(key=lambda item: item["ats_score"], reverse=True)
    return ranked[:limit]
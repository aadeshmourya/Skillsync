"""
SkillSync Notification Service
================================
Handles email notifications to users when new jobs are scraped.
For each user with an active resume, calculates ATS scores against
new jobs and sends a digest email with their top matches.
"""
from app.database import users_collection
from app.services.ai_matcher import calculate_match_score
from app.services.email_service import send_otp_email  # reuse SMTP setup
from app.config import settings

import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart


async def send_job_digest_email(email: str, matches: list[dict], total_new: int) -> bool:
    """
    Sends a new jobs digest email to a user with their top ATS-matched listings.
    """
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"SkillSync — {total_new} New Job{'s' if total_new != 1 else ''} Match Your Profile"
        msg["From"] = f"SkillSync <{settings.GMAIL_USER}>"
        msg["To"] = email

        # Build job cards HTML
        job_cards = ""
        for match in matches[:5]:  # top 5 only
            score = match["score"]
            score_color = "#22c55e" if score >= 70 else "#f5a623" if score >= 50 else "#ef4444"
            url = match.get("url") or "#"
            job_cards += f"""
            <div style="background:#181b22;border:1px solid #23262f;border-radius:10px;padding:20px;margin-bottom:16px;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;">
                    <div>
                        <p style="font-size:1rem;font-weight:700;color:#f0f0f0;margin:0 0 4px 0;">{match['title']}</p>
                        <p style="font-size:0.82rem;color:#8b8f9e;margin:0;">{match['company']} · {match.get('location','Remote')}</p>
                    </div>
                    <div style="background:{score_color}22;border:1px solid {score_color}44;border-radius:20px;padding:4px 12px;flex-shrink:0;margin-left:12px;">
                        <span style="color:{score_color};font-size:0.8rem;font-weight:700;">{score}% match</span>
                    </div>
                </div>
                <a href="{url}" style="display:inline-block;margin-top:10px;background:#f5a623;color:#0a0b0f;font-size:0.78rem;font-weight:700;padding:6px 16px;border-radius:6px;text-decoration:none;">
                    View Job →
                </a>
            </div>
            """

        html = f"""
        <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px;background:#0a0b0f;color:#f0f0f0;border-radius:12px;">

            <h1 style="font-size:1.4rem;margin-bottom:4px;color:#f0f0f0;">
                Skill<span style="color:#f5a623;">Sync</span>
            </h1>
            <p style="color:#8b8f9e;font-size:0.85rem;margin-bottom:32px;">AI Career Assistant</p>

            <h2 style="font-size:1.1rem;font-weight:700;color:#f0f0f0;margin-bottom:8px;">
                🎯 {total_new} New Job{' has' if total_new == 1 else 's have'} been added
            </h2>
            <p style="color:#8b8f9e;font-size:0.88rem;margin-bottom:24px;">
                Here are your top matches based on your active resume:
            </p>

            {job_cards}

            <div style="border-top:1px solid #23262f;margin-top:28px;padding-top:20px;text-align:center;">
                <a href="{settings.FRONTEND_URL.rstrip('/')}/dashboard/analyzer"
                   style="background:#f5a623;color:#0a0b0f;font-weight:700;padding:12px 28px;border-radius:8px;text-decoration:none;font-size:0.88rem;">
                    View All Jobs in SkillSync
                </a>
            </div>

            <p style="color:#4a4e5c;font-size:0.72rem;margin-top:24px;text-align:center;">
                You're receiving this because you have an account on SkillSync.
            </p>
        </div>
        """

        msg.attach(MIMEText(html, "html"))

        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(settings.GMAIL_USER, settings.GMAIL_APP_PASSWORD)
            server.sendmail(settings.GMAIL_USER, email, msg.as_string())

        print(f"✅ [NOTIFY] Job digest sent to {email} ({len(matches)} matches)")
        return True

    except Exception as e:
        print(f"⚠️  [NOTIFY] Failed to send digest to {email}: {e}")
        return False


async def notify_users_of_new_jobs(new_jobs: list[dict]) -> None:
    """
    Called after each scraper run.
    For every user with an active resume, scores the new jobs and
    sends a digest email with their top matches (score >= 40%).
    """
    if not new_jobs:
        return

    print(f"📬 [NOTIFY] Processing job notifications for {len(new_jobs)} new job(s)...")

    # Get all users who have an active resume
    cursor = users_collection.find(
        {"active_resume_id": {"$exists": True, "$ne": None}},
        {"email": 1, "resumes": 1, "active_resume_id": 1}
    )

    notified = 0
    async for user in cursor:
        try:
            email = user.get("email")
            active_id = user.get("active_resume_id")
            resumes = user.get("resumes", [])

            active_resume = next(
                (r for r in resumes if r.get("resume_id") == active_id), None
            )
            if not active_resume or not active_resume.get("text"):
                continue

            resume_text = active_resume["text"]

            # Score each new job against the resume
            scored = []
            for job in new_jobs:
                score, _ = calculate_match_score(resume_text, job.get("description", ""))
                if score >= 40:  # only include meaningful matches
                    scored.append({**job, "score": score})

            if not scored:
                continue

            # Sort by score descending
            scored.sort(key=lambda x: x["score"], reverse=True)

            await send_job_digest_email(email, scored, len(new_jobs))
            notified += 1

        except Exception as e:
            print(f"⚠️  [NOTIFY] Error processing user {user.get('email')}: {e}")

    print(f"✅ [NOTIFY] Digest sent to {notified} user(s).")
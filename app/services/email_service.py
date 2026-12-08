import asyncio
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import httpx
from app.config import settings


def _send_via_smtp(to_email: str, subject: str, html: str) -> None:
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"SkillSync <{settings.GMAIL_USER}>"
    msg["To"] = to_email
    msg.attach(MIMEText(html, "html"))

    with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=8) as server:
        server.login(settings.GMAIL_USER, settings.GMAIL_APP_PASSWORD)
        server.sendmail(settings.GMAIL_USER, to_email, msg.as_string())


async def send_html_email(to_email: str, subject: str, html: str) -> bool:
    """
    Sends HTML email via HTTPS (Brevo/Resend) when configured—ideal for cloud hosts
    like Render Free that block outbound SMTP—or falls back to Gmail SMTP with a
    short timeout.
    """
    if settings.BREVO_API_KEY and settings.GMAIL_USER:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.post(
                    "https://api.brevo.com/v3/smtp/email",
                    headers={
                        "api-key": settings.BREVO_API_KEY,
                        "Content-Type": "application/json",
                    },
                    json={
                        "sender": {"name": "SkillSync", "email": settings.GMAIL_USER},
                        "to": [{"email": to_email}],
                        "subject": subject,
                        "htmlContent": html,
                    },
                )
                resp.raise_for_status()
            print(f"✅ [EMAIL:BREVO] Email sent to {to_email}")
            return True
        except httpx.HTTPStatusError as e:
            print(f"⚠️  [EMAIL:BREVO] HTTP {e.response.status_code} for {to_email}: {e.response.text}")
        except Exception as e:
            print(f"⚠️  [EMAIL:BREVO] Failed for {to_email}: {e}")

    if settings.RESEND_API_KEY:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.post(
                    "https://api.resend.com/emails",
                    headers={
                        "Authorization": f"Bearer {settings.RESEND_API_KEY}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "from": settings.RESEND_FROM_EMAIL,
                        "to": [to_email],
                        "subject": subject,
                        "html": html,
                    },
                )
                resp.raise_for_status()
            print(f"✅ [EMAIL:RESEND] Email sent to {to_email}")
            return True
        except Exception as e:
            print(f"⚠️  [EMAIL:RESEND] Failed for {to_email}: {e}")

    if not settings.GMAIL_USER or not settings.GMAIL_APP_PASSWORD:
        print(f"⚠️  [EMAIL] No email provider configured for {to_email}")
        return False

    try:
        await asyncio.to_thread(_send_via_smtp, to_email, subject, html)
        print(f"✅ [EMAIL:SMTP] Email sent to {to_email}")
        return True
    except Exception as e:
        print(f"⚠️  [EMAIL:SMTP] Failed for {to_email}: {e}")
        return False


async def send_otp_email(email: str, otp: str) -> bool:
    """
    Sends the OTP to the user's email.
    Returns True on success, False on failure.
    """
    html = f"""
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #0a0b0f; color: #f0f0f0; border-radius: 12px;">

        <h1 style="font-size: 1.5rem; margin-bottom: 8px; color: #f0f0f0;">
            Skill<span style="color: #f5a623;">Sync</span>
        </h1>
        <p style="color: #8b8f9e; font-size: 0.9rem; margin-bottom: 32px;">
            AI Career Assistant
        </p>

        <p style="color: #f0f0f0; margin-bottom: 24px;">
            Your one-time login code is:
        </p>

        <div style="background: #181b22; border: 1px solid #f5a62344; border-radius: 10px; padding: 24px; text-align: center; margin-bottom: 24px;">
            <span style="font-size: 2.5rem; font-weight: 800; letter-spacing: 0.2em; color: #f5a623;">
                {otp}
            </span>
        </div>

        <p style="color: #8b8f9e; font-size: 0.8rem;">
            This code expires in <strong style="color: #f0f0f0;">5 minutes</strong>.
            If you didn't request this, you can safely ignore this email.
        </p>

    </div>
    """
    return await send_html_email(email, "Your SkillSync Login Code", html)
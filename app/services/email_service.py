import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import settings


async def send_otp_email(email: str, otp: str) -> bool:
    """
    Sends the OTP to the user's email via Gmail SMTP.
    Returns True on success, False on failure.
    """
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = "Your SkillSync Login Code"
        msg["From"] = f"SkillSync <{settings.GMAIL_USER}>"
        msg["To"] = email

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

        msg.attach(MIMEText(html, "html"))

        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(settings.GMAIL_USER, settings.GMAIL_APP_PASSWORD)
            server.sendmail(settings.GMAIL_USER, email, msg.as_string())

        print(f"✅ [EMAIL] OTP sent to {email}")
        return True

    except Exception as e:
        print(f"⚠️  [EMAIL] Failed to send OTP to {email}: {e}")
        return False
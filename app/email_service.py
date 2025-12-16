import smtplib
import ssl
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional

from core.config import settings
from pricing import cents_to_dollars


def _build_transport():
    if not settings.smtp_host or not settings.smtp_from_email:
        raise RuntimeError("SMTP is not configured. Missing host or from_email.")

    last_error: Exception | None = None

    def try_ssl():
        context = ssl.create_default_context()
        server = smtplib.SMTP_SSL(settings.smtp_host, settings.smtp_port, timeout=40, context=context)
        if settings.smtp_username and settings.smtp_password:
            server.login(settings.smtp_username, settings.smtp_password)
        return server

    def try_starttls():
        server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=40)
        server.ehlo()
        server.starttls(context=ssl.create_default_context())
        server.ehlo()
        if settings.smtp_username and settings.smtp_password:
            server.login(settings.smtp_username, settings.smtp_password)
        return server

    # Primary path per config
    try:
        if settings.smtp_use_ssl:
            return try_ssl()
        if settings.smtp_use_tls:
            return try_starttls()
        # No security requested
        server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=40)
        if settings.smtp_username and settings.smtp_password:
            server.login(settings.smtp_username, settings.smtp_password)
        return server
    except Exception as e:
        last_error = e

    # Fallback attempts (switch mode)
    try:
        return try_starttls() if settings.smtp_use_ssl else try_ssl()
    except Exception as e2:
        # Prefer original error detail
        raise RuntimeError(f"SMTP connect failed. Primary: {last_error}; Fallback: {e2}")


def send_email(to_email: str, subject: str, text_body: str) -> bool:
    transport = _build_transport()
    msg = MIMEMultipart()
    msg["From"] = settings.smtp_from_email or "noreply@zoroz"
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.attach(MIMEText(text_body, "plain"))
    try:
        transport.sendmail(msg["From"], [to_email], msg.as_string())
        return True
    finally:
        try:
            transport.quit()
        except Exception:
            pass


def send_welcome_email(to_email: str, first_name: Optional[str]) -> bool:
    name = first_name or "there"
    subject = "Welcome to Zoroz"
    body = f"Hello {name},\n\nWelcome to Zoroz! We're glad to serve your laundry needs.\n\nTeam Zoroz"
    return send_email(to_email, subject, body)


def send_order_created_email(to_email: str, order_id: int, total_cents: int) -> bool:
    subject = f"Zoroz Order #{order_id} Created"
    total_dollars = cents_to_dollars(total_cents)
    body = f"Your order #{order_id} has been created. Total: ${total_dollars}."
    return send_email(to_email, subject, body)


def send_order_status_email(to_email: str, order_id: int, status_value: str) -> bool:
    subject = f"Zoroz Order #{order_id} Status Update"
    body = f"Your order #{order_id} status is now: {status_value}."
    return send_email(to_email, subject, body)


def send_reset_otp_email(to_email: str, otp_code: str) -> bool:
    subject = "Zoroz Password Reset OTP"
    body = f"Your OTP code is: {otp_code}. It will expire in 10 minutes."
    return send_email(to_email, subject, body)


def send_order_declined_email(to_email: str, order_id: int, reason: str, customer_name: Optional[str] = None) -> bool:
    name = (customer_name or "Customer").strip()
    subject = f"Zoroz Order #{order_id} Declined"
    body = (
        f"Hello {name},\n\n"
        f"We're sorry to inform you that your order #{order_id} has been declined by our team.\n\n"
        f"Reason: {reason}\n\n"
        f"If you believe this was a mistake or need assistance, please reply to this email.\n\n"
        f"— Team Zoroz"
    )
    return send_email(to_email, subject, body)

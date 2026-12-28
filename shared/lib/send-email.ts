import { Resend } from "resend";
import nodemailer from "nodemailer";
import { z } from "zod";

export function mailConfigured() {
  return Boolean(
    process.env.SMTP_HOST
      ? process.env.SMTP_USER && process.env.SMTP_PASS
      : process.env.RESEND_API_KEY,
  );
}

const escapeHtml = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export function brasaEmail(
  to: string,
  title: string,
  text: string,
  address: string,
) {
  const from = "BRASA <" + z.email().parse(address) + ">";
  const subject = "BRASA — " + title;
  const htmlText = text
    .split("\n")
    .map((line) => {
      if (!/^https?:\/\//.test(line)) return escapeHtml(line);
      const action = line.includes("/api/auth/verify?")
        ? "Подтвердить почту"
        : "Перейти к оплате";
      return (
        '<a style="display:inline-block;margin:20px 0;padding:16px 26px;background:#ca3822;border-radius:28px;color:white;font-weight:bold;text-decoration:none" href="' +
        escapeHtml(line) +
        '">' +
        action +
        "</a>"
      );
    })
    .join("<br>");
  const html =
    '<div lang="ru" style="background:#f5f5f5;padding:30px 12px;font-family:Arial,sans-serif;color:#131313"><div style="background:#fff;max-width:500px;margin:auto;padding:32px;border-radius:24px"><strong style="font:900 30px Georgia,serif">BRASA<span style="color:#ca3822">.</span></strong><h1 style="font-size:24px">' +
    escapeHtml(title) +
    '</h1><p style="font-size:16px;line-height:1.55">' +
    htmlText +
    '</p><p style="font-size:12px;color:#666;border-top:1px solid #eee;padding-top:20px">BRASA · Городской ресторан<br>Если вы не запрашивали это письмо, просто проигнорируйте его.</p></div></div>';
  return { from, to: z.email().parse(to), subject, text, html };
}

export async function sendEmail(to: string, title: string, text: string) {
  const {
    SMTP_HOST: host,
    SMTP_USER: user,
    SMTP_PASS: pass,
    EMAIL_FROM: sender,
  } = process.env;
  if (host) {
    if (!user || !pass) throw new Error("SMTP not configured");
    const port = Number(process.env.SMTP_PORT || 465);
    const smtp = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: true,
      auth: { user, pass },
      connectionTimeout: 10000,
      socketTimeout: 20000,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
    await smtp.sendMail(brasaEmail(to, title, text, sender || user));
    return;
  }
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send(
    brasaEmail(to, title, text, sender || "onboarding@resend.dev"),
  );
  if (error) throw new Error("Mail provider rejected the message");
}

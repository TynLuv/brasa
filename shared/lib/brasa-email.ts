import { z } from "zod";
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

export async function resendMail(
  config: {
    RESEND_API_KEY?: string;
    EMAIL_FROM?: string;
    [key: string]: string | undefined;
  },
  to: string,
  title: string,
  text: string,
  key?: string,
) {
  if (!config.RESEND_API_KEY) throw new Error("Missing Resend configuration");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(9000),
    headers: {
      Authorization: "Bearer " + config.RESEND_API_KEY,
      "Content-Type": "application/json",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: JSON.stringify(
      brasaEmail(to, title, text, config.EMAIL_FROM || "onboarding@resend.dev"),
    ),
  });
  if (!r.ok) {
    console.error("Resend rejected message", r.status);
    throw new Error("Resend unavailable");
  }
  const { id } = await r.json();
  if (!id) throw new Error("No mail id");
  return id as string;
}

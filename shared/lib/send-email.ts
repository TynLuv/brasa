import { brasaEmail, resendMail } from "./brasa-email";
export { brasaEmail } from "./brasa-email";
import nodemailer from "nodemailer";

export function mailConfigured() {
  return Boolean(
    process.env.SMTP_HOST
      ? process.env.SMTP_USER && process.env.SMTP_PASS
      : process.env.RESEND_API_KEY,
  );
}

export async function sendEmail(
  to: string,
  title: string,
  text: string,
  key?: string,
) {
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
    const result = await smtp.sendMail({
      ...brasaEmail(to, title, text, sender || user),
      ...(key
        ? { messageId: "<" + key + "@" + (sender || user).split("@")[1] + ">" }
        : {}),
    });
    if (!result.accepted.length) throw Error("SMTP rejected message");
    return;
  }
  await resendMail(process.env, to, title, text, key);
}

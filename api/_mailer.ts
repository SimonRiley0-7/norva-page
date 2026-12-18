import nodemailer from 'nodemailer';

export function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendMail({
  subject,
  text,
  replyTo,
  to: overrideTo,
  fromEmail,
}: {
  subject: string;
  text: string;
  replyTo?: string;
  to?: string;
  fromEmail?: string;
}) {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || 465);
  const to = overrideTo || process.env.MAIL_TO || 'hello@meetnorva.com';

  if (!host || !user || !pass) {
    throw new Error('SMTP is not configured.');
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `"Norva" <${fromEmail || user}>`,
    to,
    replyTo: replyTo || fromEmail,
    subject,
    text,
  });
}

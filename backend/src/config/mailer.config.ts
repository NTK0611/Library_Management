import nodemailer, { Transporter } from 'nodemailer';
import { env } from './env.config';

let transporter: Transporter | null = null;

export const isMailerConfigured = (): boolean => Boolean(env.smtpHost && env.smtpUser && env.smtpPass);

export const getMailer = (): Transporter => {
  if (!transporter) {
    if (isMailerConfigured()) {
      transporter = nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        secure: env.smtpSecure,
        auth: {
          user: env.smtpUser,
          pass: env.smtpPass,
        },
      });
    } else {
      // Safe local dev fallback when SMTP credentials are not configured
      transporter = nodemailer.createTransport({ jsonTransport: true });
    }
  }
  return transporter;
};

export async function sendMail(options: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<{ messageId: string; simulated: boolean }> {
  const mailer = getMailer();
  const info = await mailer.sendMail({
    from: env.mailFrom,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
  });
  const simulated = !isMailerConfigured();
  if (simulated) {
    console.log(`[Mailer:DEV] Simulated email to ${options.to} | Subject: ${options.subject}`);
  }
  return { messageId: info.messageId ?? 'simulated', simulated };
}

import nodemailer from 'nodemailer';
import { logger } from '../../config/logger.js';

/** @param env Validated environment containing the SMTP_* variables. */
export function createMailer(env) {
  const isConfigured = Boolean(env.SMTP_HOST && env.SMTP_FROM);
  const transport = isConfigured
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
      })
    : null;
  return {
    isConfigured,
    /** Resolves to whether the message was handed over. Failures are logged and never thrown. */
    async sendMail({ to, subject, text }) {
      if (!transport || !to) return false;
      try {
        await transport.sendMail({ from: env.SMTP_FROM, to, subject, text });
        return true;
      } catch (error) {
        logger.error({ err: error }, 'E-mail delivery failed');
        return false;
      }
    },
  };
}

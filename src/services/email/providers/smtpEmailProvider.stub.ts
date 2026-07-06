import type { IEmailProvider } from '../types';

/**
 * Stub for Gmail SMTP integration.
 * Replace with nodemailer, Resend, SendGrid, etc. on the backend.
 */
export class SmtpEmailProvider implements IEmailProvider {
  async send(): Promise<{ success: boolean; message: string }> {
    throw new Error(
      'SMTP provider not configured. Implement server-side email sending.',
    );
  }
}

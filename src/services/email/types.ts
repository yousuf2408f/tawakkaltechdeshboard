export interface EmailPayload {
  to: string;
  subject: string;
  body: string;
}

export interface IEmailProvider {
  send(payload: EmailPayload): Promise<{ success: boolean; message: string }>;
}

export interface PasswordResetEmailData {
  email: string;
  resetLink: string;
}

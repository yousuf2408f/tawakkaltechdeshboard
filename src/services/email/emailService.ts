import type { IEmailProvider, PasswordResetEmailData } from './types';

export class MockEmailProvider implements IEmailProvider {
  async send(): Promise<{ success: boolean; message: string }> {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { success: true, message: 'Email sent successfully (simulated)' };
  }
}

export async function sendPasswordResetEmail(
  provider: IEmailProvider,
  data: PasswordResetEmailData,
): Promise<{ success: boolean; message: string }> {
  return provider.send({
    to: data.email,
    subject: 'Password Reset - Tawakkal Accounting',
    body: `Click the following link to reset your password: ${data.resetLink}`,
  });
}

import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;

export const resend = resendApiKey ? new Resend(resendApiKey) : null;

export async function sendInviteEmail(params: {
  to: string;
  inviterName: string;
  inviteToken: string;
}) {
  if (!resend) {
    console.log("[EMAIL MOCK] Invite email to:", params.to, "token:", params.inviteToken);
    return { success: true, mock: true };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const inviteLink = `${appUrl}/auth/register?token=${params.inviteToken}`;

  try {
    const data = await resend.emails.send({
      from: "Tennis App <noreply@tennisapp.com>",
      to: params.to,
      subject: `${params.inviterName} invited you to join Tennis App!`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h1 style="color: #16a34a;">Tennis App</h1>
          <p><strong>${params.inviterName}</strong> has invited you to join Tennis App!</p>
          <p>Click the link below to create your profile and view your match results:</p>
          <a href="${inviteLink}" style="display: inline-block; background: #16a34a; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; margin: 16px 0;">
            Accept Invitation
          </a>
          <p style="color: #666; font-size: 12px;">If you did not expect this invitation, you can ignore this email.</p>
        </div>
      `,
    });
    return { success: true, data };
  } catch (error) {
    console.error("[EMAIL ERROR]", error);
    return { success: false, error };
  }
}

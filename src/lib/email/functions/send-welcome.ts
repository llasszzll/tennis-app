import { resend, FROM, APP_URL } from "../client";
import { welcomeEmailHtml } from "../templates/welcome";

export async function sendWelcomeEmail(params: { to: string; name: string }) {
  if (!resend) {
    console.log("[EMAIL MOCK] welcome →", params.to);
    return;
  }
  await resend.emails.send({
    from: FROM,
    to: params.to,
    subject: `Welcome to TennisScore, ${params.name}! 🎾`,
    html: welcomeEmailHtml({ name: params.name, appUrl: APP_URL }),
  });
}

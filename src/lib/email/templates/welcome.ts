import { wrapEmail } from "./shared";

export function welcomeEmailHtml(params: { name: string; appUrl: string }): string {
  const { name, appUrl } = params;
  return wrapEmail(`
    <h1 style="font-size:22px;font-weight:900;color:#111;margin:0 0 8px">Game, Set, Match — you're in. 🎾</h1>
    <p style="color:#555;font-size:15px;margin:0 0 20px">Your account is live, ${name}. Here's how to get started:</p>
    <table style="width:100%;border-collapse:collapse;margin:0 0 24px">
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:14px;color:#333">🎾&nbsp;&nbsp;Create your first match</td>
      </tr>
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:14px;color:#333">👥&nbsp;&nbsp;Invite an opponent</td>
      </tr>
      <tr>
        <td style="padding:10px 0;font-size:14px;color:#333">🏆&nbsp;&nbsp;Join or create a club</td>
      </tr>
    </table>
    <div style="text-align:center;margin:0 0 8px">
      <a href="${appUrl}/dashboard" style="display:inline-block;background:#16a34a;color:white;padding:13px 32px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:700">
        Go to your dashboard
      </a>
    </div>
  `, appUrl);
}

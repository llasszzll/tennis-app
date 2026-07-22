import { wrapEmail } from "./shared";

export function matchCreatedEmailHtml(params: {
  recipientName: string;
  opponentName: string;
  matchUrl: string;
  appUrl: string;
}): string {
  const { recipientName, opponentName, matchUrl, appUrl } = params;
  return wrapEmail(`
    <h1 style="font-size:22px;font-weight:900;color:#111;margin:0 0 6px">Your match is live 🎾</h1>
    <p style="color:#555;font-size:15px;margin:0 0 20px">Hi ${recipientName}, your match has been created.</p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:20px;margin:0 0 20px;text-align:center">
      <span style="font-size:18px;font-weight:800;color:#111">You</span>
      <span style="font-size:20px;margin:0 16px;color:#16a34a">🆚</span>
      <span style="font-size:18px;font-weight:800;color:#111">${opponentName}</span>
    </div>
    <p style="color:#555;font-size:14px;margin:0 0 20px">
      Share the link below so someone can keep score, or score it yourself.
    </p>
    <div style="text-align:center;margin:0 0 16px">
      <a href="${matchUrl}" style="display:inline-block;background:#16a34a;color:white;padding:13px 32px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:700">
        Score this match
      </a>
    </div>
    <p style="text-align:center;font-size:11px;color:#aaa;margin:0;word-break:break-all">${matchUrl}</p>
  `, appUrl);
}

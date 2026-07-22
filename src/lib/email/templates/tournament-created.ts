import { wrapEmail } from "./shared";

export function tournamentCreatedEmailHtml(params: {
  recipientName: string;
  tournamentName: string;
  clubName: string;
  date: string;
  tournamentUrl: string;
  appUrl: string;
}): string {
  const { recipientName, tournamentName, clubName, date, tournamentUrl, appUrl } = params;
  const formatted = new Date(date).toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  return wrapEmail(`
    <h1 style="font-size:22px;font-weight:900;color:#111;margin:0 0 6px">Tournament Created 🎾</h1>
    <p style="color:#555;font-size:15px;margin:0 0 20px">Hi ${recipientName}, your tournament is ready to go.</p>
    <div style="background:#f9f9f9;border:1px solid #e5e5e5;border-radius:10px;padding:16px;margin:0 0 20px">
      <table style="width:100%;border-collapse:collapse">
        <tr>
          <td style="padding:6px 0;font-size:13px;color:#888;width:90px">Tournament</td>
          <td style="padding:6px 0;font-size:14px;font-weight:700;color:#111">${tournamentName}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;font-size:13px;color:#888">Club</td>
          <td style="padding:6px 0;font-size:14px;color:#333">${clubName}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;font-size:13px;color:#888">Date</td>
          <td style="padding:6px 0;font-size:14px;color:#333">${formatted}</td>
        </tr>
      </table>
    </div>
    <p style="color:#555;font-size:14px;margin:0 0 10px;font-weight:600">Next steps:</p>
    <table style="width:100%;border-collapse:collapse;margin:0 0 24px">
      <tr><td style="padding:8px 0;border-bottom:1px solid #f0f0f0;font-size:14px;color:#333">✓&nbsp;&nbsp;Add teams</td></tr>
      <tr><td style="padding:8px 0;border-bottom:1px solid #f0f0f0;font-size:14px;color:#333">✓&nbsp;&nbsp;Generate schedule</td></tr>
      <tr><td style="padding:8px 0;font-size:14px;color:#333">✓&nbsp;&nbsp;Start matches</td></tr>
    </table>
    <div style="text-align:center">
      <a href="${tournamentUrl}" style="display:inline-block;background:#16a34a;color:white;padding:13px 32px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:700">
        Open tournament
      </a>
    </div>
  `, appUrl);
}

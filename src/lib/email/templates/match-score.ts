import { wrapEmail } from "./shared";

interface SetRow { setNumber: number; team1Games: number; team2Games: number; winner?: string | null }

export function matchScoreEmailHtml(params: {
  senderName: string;
  team1Name: string;
  team2Name: string;
  sets: SetRow[];
  winnerName: string;
  appUrl: string;
}): string {
  const { senderName, team1Name, team2Name, sets, winnerName, appUrl } = params;

  const team1Sets = sets.filter((s) => s.winner === team1Name).length;
  const team2Sets = sets.filter((s) => s.winner === team2Name).length;

  const rows = sets.map((s) => `
    <tr>
      <td style="padding:6px 12px;border-bottom:1px solid #e5e5e5;text-align:center;font-size:16px;font-weight:700">${s.setNumber}</td>
      <td style="padding:6px 12px;border-bottom:1px solid #e5e5e5;text-align:center;font-size:16px;font-weight:700">${s.team1Games}</td>
      <td style="padding:6px 12px;border-bottom:1px solid #e5e5e5;text-align:center;font-size:16px;font-weight:700">${s.team2Games}</td>
    </tr>
  `).join("");

  return wrapEmail(`
    <p style="color:#555;font-size:15px;margin:0 0 16px">${senderName} shared a match result with you.</p>
    <div style="text-align:center;margin:0 0 20px">
      <p style="font-size:13px;color:#888;margin:0 0 4px">Winner</p>
      <p style="font-size:26px;font-weight:900;color:#16a34a;margin:0">${winnerName}</p>
      <p style="font-size:13px;color:#aaa;margin:6px 0 0">${team1Sets} – ${team2Sets} sets</p>
    </div>
    <table style="width:100%;border-collapse:collapse;margin:0 0 20px">
      <thead>
        <tr>
          <th style="padding:8px 12px;border-bottom:2px solid #16a34a;color:#16a34a;font-size:11px;text-transform:uppercase;text-align:center">Set</th>
          <th style="padding:8px 12px;border-bottom:2px solid #16a34a;color:#16a34a;font-size:11px;text-transform:uppercase;text-align:center">${team1Name}</th>
          <th style="padding:8px 12px;border-bottom:2px solid #16a34a;color:#16a34a;font-size:11px;text-transform:uppercase;text-align:center">${team2Name}</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div style="display:flex;justify-content:space-between;border-top:1px solid #e5e5e5;padding-top:16px">
      <div style="text-align:center;flex:1">
        <p style="font-size:12px;color:#999;margin:0">${team1Name}</p>
        <p style="font-size:22px;font-weight:900;color:#111;margin:4px 0 0">${team1Sets}</p>
      </div>
      <div style="text-align:center;flex:1">
        <p style="font-size:12px;color:#999;margin:0">${team2Name}</p>
        <p style="font-size:22px;font-weight:900;color:#111;margin:4px 0 0">${team2Sets}</p>
      </div>
    </div>
  `, appUrl);
}

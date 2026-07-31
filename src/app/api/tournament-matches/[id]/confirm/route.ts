import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import { TournamentMatch } from "@/models/TournamentMatch";
import { TournamentTeam } from "@/models/TournamentTeam";
import { Tournament } from "@/models/Tournament";
import { Club } from "@/models/Club";
import Player from "@/models/Player";
import { sendInviteEmail } from "@/lib/resend";

/**
 * POST /api/tournament-matches/[id]/confirm
 * Body: { action: "confirm" | "dispute" }
 *
 * Three-way confirmation:
 *   - Any watcher scores the match
 *   - team1 lead confirms in their own account
 *   - team2 lead confirms in their own account
 *   - Both confirmed → status = "completed"
 *   - Either disputes → both confirmations reset, status = "in_progress"
 *   - Club admins can confirm on behalf of either side
 */
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const match = await TournamentMatch.findById(params.id);
    if (!match) return NextResponse.json({ error: "Match not found" }, { status: 404 });

    if (match.status !== "pending_confirmation") {
      return NextResponse.json({ error: "Match is not pending confirmation" }, { status: 400 });
    }

    const { action } = await request.json();
    if (action !== "confirm" && action !== "dispute") {
      return NextResponse.json({ error: "action must be 'confirm' or 'dispute'" }, { status: 400 });
    }

    // Determine if caller is a club admin/manager (bypass team-lead check)
    const tournament = await Tournament.findById(match.tournament).select("club");
    const club = tournament ? await Club.findById(tournament.club).select("adminUser managers") : null;
    const isClubAdmin =
      club?.adminUser.toString() === userId ||
      club?.managers.some((m) => m.toString() === userId);

    // Find the caller's player profile and which side they're on
    const userPlayer = await Player.findOne({ userRef: userId }).select("_id").lean();
    let callerSide: "team1" | "team2" | null = null;
    let isTeamLead = false;

    if (userPlayer) {
      const team1 = await TournamentTeam.findById(match.team1);
      const team2 = await TournamentTeam.findById(match.team2);
      const pid = userPlayer._id.toString();

      if (team1?.players.some((p) => p.player.toString() === pid)) {
        callerSide = "team1";
        isTeamLead = team1.players.some((p) => p.player.toString() === pid && p.isLead);
        if (!team1.players.some((p) => p.isLead)) isTeamLead = true; // no lead assigned → any player can confirm
      } else if (team2?.players.some((p) => p.player.toString() === pid)) {
        callerSide = "team2";
        isTeamLead = team2.players.some((p) => p.player.toString() === pid && p.isLead);
        if (!team2.players.some((p) => p.isLead)) isTeamLead = true;
      }
    }

    // Must be a team lead or club admin
    if (!isClubAdmin && !isTeamLead) {
      return NextResponse.json(
        { error: "Only team leads or club admins can confirm scores" },
        { status: 403 }
      );
    }

    if (action === "dispute") {
      match.team1Confirmed = false;
      match.team2Confirmed = false;
      match.team1ConfirmedBy = undefined;
      match.team2ConfirmedBy = undefined;
      match.disputedBy = userId as unknown as typeof match.disputedBy;
      match.status = "in_progress";
      await match.save();
      return NextResponse.json({ message: "Score disputed. Match is back in progress.", match });
    }

    // action === "confirm"
    // Club admins can confirm both sides at once; team leads confirm their own side
    if (isClubAdmin && !callerSide) {
      // Admin not on either team: confirm both sides
      match.team1Confirmed = true;
      match.team2Confirmed = true;
      match.team1ConfirmedBy = userId as unknown as typeof match.team1ConfirmedBy;
      match.team2ConfirmedBy = userId as unknown as typeof match.team2ConfirmedBy;
    } else {
      const side = callerSide ?? (isClubAdmin ? "team1" : null);
      if (side === "team1") {
        match.team1Confirmed = true;
        match.team1ConfirmedBy = userId as unknown as typeof match.team1ConfirmedBy;
      } else if (side === "team2") {
        match.team2Confirmed = true;
        match.team2ConfirmedBy = userId as unknown as typeof match.team2ConfirmedBy;
      }
    }

    // Complete the match when both sides have confirmed
    if (match.team1Confirmed && match.team2Confirmed) {
      match.status = "completed";
      if (match.team1GamesWon > match.team2GamesWon) {
        match.winner = match.team1;
      } else if (match.team2GamesWon > match.team1GamesWon) {
        match.winner = match.team2;
      }
    }

    await match.save();

    const bothConfirmed = match.team1Confirmed && match.team2Confirmed;

    // Send invite emails to unlinked players after match completes
    if (bothConfirmed) {
      try {
        const [ct1, ct2] = await Promise.all([
          TournamentTeam.findById(match.team1).populate("players.player").lean(),
          TournamentTeam.findById(match.team2).populate("players.player").lean(),
        ]);
        const allTeamPlayers = [...(ct1?.players ?? []), ...(ct2?.players ?? [])];
        for (const tp of allTeamPlayers) {
          // player is already populated — no additional DB call needed
          const player = tp.player as unknown as {
            inviteEmail?: string;
            inviteToken?: string;
            inviteAccepted?: boolean;
            userRef?: unknown;
          };
          if (player?.inviteEmail && player.inviteToken && !player.inviteAccepted && !player.userRef) {
            sendInviteEmail({
              to: player.inviteEmail,
              inviterName: "TennisScore",
              inviteToken: player.inviteToken,
            }).catch(() => {});
          }
        }
      } catch (e) {
        console.error("[confirm] invite email error", e);
      }
    }

    return NextResponse.json({
      message: bothConfirmed
        ? "Both teams confirmed. Match completed."
        : "Confirmation recorded. Waiting for the other team.",
      match,
    });
  } catch (err) {
    console.error("[POST /api/tournament-matches/[id]/confirm]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

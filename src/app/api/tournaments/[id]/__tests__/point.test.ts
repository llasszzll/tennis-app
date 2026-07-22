import { POST } from "@/app/api/tournament-matches/[id]/point/route";
import mongoose from "mongoose";

const SCORER_ID = "cccccccccccccccccccccccc";
const ADMIN_ID  = "dddddddddddddddddddddddd";

let mockUserId = SCORER_ID;
jest.mock("@/lib/auth", () => ({
  auth: jest.fn().mockImplementation(() => Promise.resolve({ user: { id: mockUserId } })),
}));

async function buildMatchFixture(opts: { scorerOnTeam?: boolean; isClubAdmin?: boolean } = {}) {
  const Player = (await import("@/models/Player")).default;
  const { TournamentTeam } = await import("@/models/TournamentTeam");
  const { TournamentMatch } = await import("@/models/TournamentMatch");
  const { Tournament } = await import("@/models/Tournament");
  const { Club } = await import("@/models/Club");

  const p1 = await Player.create({ fullName: "Alice", gender: "female" });
  const p2 = await Player.create({ fullName: "Bob", gender: "male" });

  const adminObjectId = new mongoose.Types.ObjectId(ADMIN_ID);
  let scorerOnTeamPlayer = null;
  if (opts.scorerOnTeam) {
    scorerOnTeamPlayer = await Player.create({
      fullName: "Scorer",
      gender: "male",
      userRef: new mongoose.Types.ObjectId(SCORER_ID),
    });
  }

  const club = await Club.create({
    name: "TestClub",
    adminUser: opts.isClubAdmin
      ? new mongoose.Types.ObjectId(mockUserId)
      : adminObjectId,
    plan: "club" as const,
    subscriptionStatus: "active" as const,
  });

  const tournament = await Tournament.create({
    club: club._id,
    name: "T",
    date: new Date(),
    gameTypes: ["mens_singles"],
    status: "active",
    createdBy: adminObjectId,
  });

  const team1Players: { player: mongoose.Types.ObjectId; gender: "male" | "female"; isLead: boolean }[] = [
    { player: p1._id, gender: "female", isLead: true },
  ];
  if (scorerOnTeamPlayer) {
    team1Players.push({ player: scorerOnTeamPlayer._id, gender: "male", isLead: false });
  }
  const t1 = await TournamentTeam.create({
    tournament: tournament._id,
    club: club._id,
    name: "Team 1",
    players: team1Players,
  });

  const t2 = await TournamentTeam.create({
    tournament: tournament._id,
    club: club._id,
    name: "Team 2",
    players: [{ player: p2._id, gender: "male" as const, isLead: true }],
  });

  const match = await TournamentMatch.create({
    tournament: tournament._id,
    team1: t1._id,
    team2: t2._id,
    round: 1,
    gameType: "mens_singles",
    gamesTarget: 4,
    status: "in_progress",
    games: [{
      gameNumber: 1,
      servingPlayer: p1._id,
      servingSide: "team1",
      team1RawPoints: 0,
      team2RawPoints: 0,
      powerPoint: { usedBySide: null, activatedAtPoint: null, consumed: false },
      points: [],
      isComplete: false,
    }],
  });

  return { match, t1, t2, p1, p2, club, tournament, scorerOnTeamPlayer };
}

function mockReq(body: Record<string, unknown>) {
  return { json: async () => body } as unknown as Request;
}

describe("POST /api/tournament-matches/[id]/point — access control", () => {
  beforeEach(() => { mockUserId = SCORER_ID; });

  test("unauthenticated → 401", async () => {
    mockUserId = "";
    const { match } = await buildMatchFixture();
    const res = await POST(mockReq({ winningPlayerId: "p1", type: "ace" }), { params: { id: match._id.toString() } });
    expect(res.status).toBe(401);
  });

  test("user not on either team and not club admin → 403", async () => {
    const { match, p1 } = await buildMatchFixture({ scorerOnTeam: false });
    const res = await POST(
      mockReq({ winningPlayerId: p1._id.toString(), type: "ace" }),
      { params: { id: match._id.toString() } }
    );
    expect(res.status).toBe(403);
  });

  test("player on team1 → 200", async () => {
    const { match, p1 } = await buildMatchFixture({ scorerOnTeam: true });
    const res = await POST(
      mockReq({ winningPlayerId: p1._id.toString(), type: "ace" }),
      { params: { id: match._id.toString() } }
    );
    expect(res.status).toBe(200);
  });

  test("club admin (not on any team) → 200", async () => {
    mockUserId = ADMIN_ID;
    const { match, p1 } = await buildMatchFixture({ isClubAdmin: true });
    const res = await POST(
      mockReq({ winningPlayerId: p1._id.toString(), type: "ace" }),
      { params: { id: match._id.toString() } }
    );
    expect(res.status).toBe(200);
  });
});

describe("POST /api/tournament-matches/[id]/point — scoring", () => {
  beforeEach(() => { mockUserId = ADMIN_ID; });

  test("scoring on non-in_progress match → 400", async () => {
    const { TournamentMatch } = await import("@/models/TournamentMatch");
    const { Club } = await import("@/models/Club");
    const { Tournament } = await import("@/models/Tournament");
    const { TournamentTeam } = await import("@/models/TournamentTeam");
    const Player = (await import("@/models/Player")).default;
    const adminOid = new mongoose.Types.ObjectId(ADMIN_ID);
    const p1 = await Player.create({ fullName: "P1", gender: "male" });
    const club = await Club.create({ name: "C", adminUser: adminOid, plan: "club" as const, subscriptionStatus: "active" as const });
    const t = await Tournament.create({ club: club._id, name: "T", date: new Date(), gameTypes: ["mens_singles"], status: "active", createdBy: adminOid });
    const t1 = await TournamentTeam.create({ tournament: t._id, club: club._id, name: "T1", players: [{ player: p1._id, gender: "male" as const, isLead: true }] });
    const t2 = await TournamentTeam.create({ tournament: t._id, club: club._id, name: "T2", players: [{ player: p1._id, gender: "male" as const, isLead: true }] });
    const match = await TournamentMatch.create({ tournament: t._id, team1: t1._id, team2: t2._id, round: 1, gameType: "mens_singles", gamesTarget: 4, status: "scheduled", games: [] });

    const res = await POST(mockReq({ winningPlayerId: p1._id.toString(), type: "ace" }), { params: { id: match._id.toString() } });
    expect(res.status).toBe(400);
  });

  test("missing winningPlayerId → 400", async () => {
    mockUserId = ADMIN_ID;
    const { match } = await buildMatchFixture({ isClubAdmin: true });
    const res = await POST(mockReq({ type: "ace" }), { params: { id: match._id.toString() } });
    expect(res.status).toBe(400);
  });

  test("scoring a point → team1RawPoints incremented", async () => {
    mockUserId = ADMIN_ID;
    const { TournamentMatch } = await import("@/models/TournamentMatch");
    const { match, p1 } = await buildMatchFixture({ isClubAdmin: true });
    await POST(mockReq({ winningPlayerId: p1._id.toString(), type: "ace" }), { params: { id: match._id.toString() } });
    const updated = await TournamentMatch.findById(match._id).lean();
    expect(updated!.games[0].team1RawPoints).toBe(1);
  });

  test("scoredBy updated to current user", async () => {
    mockUserId = ADMIN_ID;
    const { TournamentMatch } = await import("@/models/TournamentMatch");
    const { match, p1 } = await buildMatchFixture({ isClubAdmin: true });
    await POST(mockReq({ winningPlayerId: p1._id.toString(), type: "ace" }), { params: { id: match._id.toString() } });
    const updated = await TournamentMatch.findById(match._id).lean();
    expect(updated!.scoredBy?.toString()).toBe(ADMIN_ID);
  });
});

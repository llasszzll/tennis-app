import { POST } from "@/app/api/matches/[id]/point/route";
import mongoose from "mongoose";

const USER1_ID = "eeeeeeeeeeeeeeeeeeeeeeee";
const BOB_ID   = "ffffffffffffffffffffffff";

let mockUserId = USER1_ID;
jest.mock("@/lib/auth", () => ({
  auth: jest.fn().mockImplementation(() =>
    mockUserId ? Promise.resolve({ user: { id: mockUserId } }) : Promise.resolve(null)
  ),
}));

async function createCasualMatch() {
  const Match = (await import("@/models/Match")).default;
  const Player = (await import("@/models/Player")).default;
  const p1 = await Player.create({ fullName: "Player 1" });
  const p2 = await Player.create({ fullName: "Player 2" });
  const match = await Match.create({
    players: [
      { player: p1._id, name: "Player 1", side: "team1" },
      { player: p2._id, name: "Player 2", side: "team2" },
    ],
    isDoubles: false,
    config: { bestOf: 3, gamesPerSet: 6, tiebreakAt: 6 },
    sets: [{ setNumber: 1, games: [], team1Games: 0, team2Games: 0 }],
    currentSet: 0,
    currentGame: 0,
    servingOrder: [p1._id, p2._id],
    currentServer: p1._id,
    status: "in_progress",
    createdBy: new mongoose.Types.ObjectId(USER1_ID),
  });
  return { match, p1, p2 };
}

function mockReq(body: Record<string, unknown>) {
  return { json: async () => body } as unknown as Request;
}

describe("POST /api/matches/[id]/point", () => {
  beforeEach(() => { mockUserId = USER1_ID; });

  test("unauthenticated → 401", async () => {
    mockUserId = "";
    const { match, p1 } = await createCasualMatch();
    const res = await POST(mockReq({ winnerId: p1._id.toString() }), { params: { id: match._id.toString() } });
    expect(res.status).toBe(401);
  });

  test("missing winnerId → 400", async () => {
    const { match } = await createCasualMatch();
    const res = await POST(mockReq({}), { params: { id: match._id.toString() } });
    expect(res.status).toBe(400);
  });

  test("match not in progress → 400", async () => {
    const Match = (await import("@/models/Match")).default;
    const { match, p1 } = await createCasualMatch();
    await Match.findByIdAndUpdate(match._id, { status: "completed" });
    const res = await POST(mockReq({ winnerId: p1._id.toString() }), { params: { id: match._id.toString() } });
    expect(res.status).toBe(400);
  });

  test("valid point → 200, score recorded", async () => {
    const { match, p1 } = await createCasualMatch();
    const res = await POST(mockReq({ winnerId: p1._id.toString() }), { params: { id: match._id.toString() } });
    expect(res.status).toBe(200);
  });

  test("scoredBy updated to current user", async () => {
    const Match = (await import("@/models/Match")).default;
    const { match, p1 } = await createCasualMatch();
    await POST(mockReq({ winnerId: p1._id.toString() }), { params: { id: match._id.toString() } });
    const updated = await Match.findById(match._id).lean();
    expect(updated?.scoredBy?.toString()).toBe(USER1_ID);
  });

  test("second user (Bob) scores → scoredBy updated to Bob", async () => {
    const Match = (await import("@/models/Match")).default;
    const { match, p1 } = await createCasualMatch();
    await POST(mockReq({ winnerId: p1._id.toString() }), { params: { id: match._id.toString() } });
    mockUserId = BOB_ID;
    await POST(mockReq({ winnerId: p1._id.toString() }), { params: { id: match._id.toString() } });
    const updated = await Match.findById(match._id).lean();
    expect(updated?.scoredBy?.toString()).toBe(BOB_ID);
  });

  test("double fault → Player.stats.totalDoubleFaults incremented", async () => {
    const Player = (await import("@/models/Player")).default;
    const { match, p1, p2 } = await createCasualMatch();
    await POST(mockReq({ winnerId: p2._id.toString(), isDoubleFault: true }), { params: { id: match._id.toString() } });
    const updated = await Player.findById(p1._id).lean();
    expect(updated?.stats?.totalDoubleFaults).toBe(1);
  });
});

describe("GET /api/matches/[id]", () => {
  test("valid match id → 200 with match data (no auth required)", async () => {
    const { GET } = await import("@/app/api/matches/[id]/route");
    const { match } = await createCasualMatch();
    const res = await GET({} as Request, { params: { id: match._id.toString() } });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.match._id.toString()).toBe(match._id.toString());
  });

  test("non-existent id → 404", async () => {
    const { GET } = await import("@/app/api/matches/[id]/route");
    const fakeId = new mongoose.Types.ObjectId().toString();
    const res = await GET({} as Request, { params: { id: fakeId } });
    expect(res.status).toBe(404);
  });
});

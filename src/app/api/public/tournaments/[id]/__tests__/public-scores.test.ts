import { GET } from "@/app/api/public/tournaments/[id]/scores/route";
import { PATCH } from "@/app/api/tournaments/[id]/route";

const OWNER_ID   = "aaaaaaaaaaaaaaaaaaaaaaaa";
const MANAGER_ID = "bbbbbbbbbbbbbbbbbbbbbbbb";

let mockUserId = OWNER_ID;
jest.mock("@/lib/auth", () => ({
  auth: jest.fn().mockImplementation(() => Promise.resolve({ user: { id: mockUserId } })),
}));

async function buildTournamentFixture(opts: { publicSharing?: boolean; ownerIs?: string } = {}) {
  const { Club } = await import("@/models/Club");
  const { Tournament } = await import("@/models/Tournament");
  const mongoose = (await import("mongoose")).default;

  const ownerId = opts.ownerIs ?? OWNER_ID;
  const club = await Club.create({
    name: `Club_${Math.random()}`,
    adminUser: new mongoose.Types.ObjectId(ownerId),
    managers: [new mongoose.Types.ObjectId(MANAGER_ID)],
    plan: "club" as const,
    subscriptionStatus: "active" as const,
  });
  const tournament = await Tournament.create({
    club: club._id,
    name: "Open 2026",
    date: new Date(),
    gameTypes: ["mens_singles"],
    status: "active",
    createdBy: new mongoose.Types.ObjectId(ownerId),
    publicSharing: opts.publicSharing ?? false,
  });
  return { club, tournament };
}

function patchReq(body: Record<string, unknown>) {
  return { json: async () => body } as unknown as Request;
}
function getReq() {
  return {} as unknown as Request;
}

describe("PATCH /api/tournaments/[id] — publicSharing toggle", () => {
  beforeEach(() => { mockUserId = OWNER_ID; });

  test("owner enables sharing → 200, publicSharing = true", async () => {
    const { Tournament } = await import("@/models/Tournament");
    const { tournament } = await buildTournamentFixture();
    const res = await PATCH(patchReq({ publicSharing: true }), { params: { id: tournament._id.toString() } });
    expect(res.status).toBe(200);
    const updated = await Tournament.findById(tournament._id).lean();
    expect(updated?.publicSharing).toBe(true);
  });

  test("manager tries to change sharing → 403", async () => {
    mockUserId = MANAGER_ID;
    const { tournament } = await buildTournamentFixture();
    const res = await PATCH(patchReq({ publicSharing: true }), { params: { id: tournament._id.toString() } });
    expect(res.status).toBe(403);
  });

  test("owner disables sharing → publicSharing = false", async () => {
    const { Tournament } = await import("@/models/Tournament");
    const { tournament } = await buildTournamentFixture({ publicSharing: true });
    await PATCH(patchReq({ publicSharing: false }), { params: { id: tournament._id.toString() } });
    const updated = await Tournament.findById(tournament._id).lean();
    expect(updated?.publicSharing).toBe(false);
  });
});

describe("GET /api/public/tournaments/[id]/scores", () => {
  test("sharing disabled → 403", async () => {
    const { tournament } = await buildTournamentFixture({ publicSharing: false });
    const res = await GET(getReq(), { params: { id: tournament._id.toString() } });
    expect(res.status).toBe(403);
  });

  test("sharing enabled → 200 with match list", async () => {
    const { tournament } = await buildTournamentFixture({ publicSharing: true });
    const res = await GET(getReq(), { params: { id: tournament._id.toString() } });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.tournament.name).toBe("Open 2026");
    expect(Array.isArray(data.matches)).toBe(true);
  });

  test("non-existent tournament → 404", async () => {
    const { default: mongoose } = await import("mongoose");
    const fakeId = new mongoose.Types.ObjectId().toString();
    const res = await GET(getReq(), { params: { id: fakeId } });
    expect(res.status).toBe(404);
  });
});

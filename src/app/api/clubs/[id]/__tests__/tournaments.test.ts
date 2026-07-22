import { POST } from "@/app/api/clubs/[id]/tournaments/route";
import mongoose from "mongoose";

const OWNER_ID   = "aaaaaaaaaaaaaaaaaaaaaaaa";
const MANAGER_ID = "bbbbbbbbbbbbbbbbbbbbbbbb";

let mockUserId = OWNER_ID;
jest.mock("@/lib/auth", () => ({ auth: jest.fn().mockImplementation(() => Promise.resolve({ user: { id: mockUserId } })) }));

async function createClub(
  ownerId: string,
  managers: string[] = [],
  plan: "free" | "club" = "club",
  status: "active" | "inactive" | "trial" = "active"
) {
  const { Club } = await import("@/models/Club");
  return Club.create({
    name: `Club_${Math.random()}`,
    adminUser: new mongoose.Types.ObjectId(ownerId),
    managers: managers.map((m) => new mongoose.Types.ObjectId(m)),
    plan,
    subscriptionStatus: status,
  });
}

function mockReq(body: Record<string, unknown>) {
  return { json: async () => body } as unknown as Request;
}

describe("POST /api/clubs/[id]/tournaments", () => {
  beforeEach(() => { mockUserId = OWNER_ID; });

  test("unauthenticated → 401", async () => {
    mockUserId = "";
    const club = await createClub(OWNER_ID);
    const res = await POST(mockReq({ name: "T", date: "2026-01-01", gameTypes: ["mens_singles"] }), { params: { id: club._id.toString() } });
    expect(res.status).toBe(401);
  });

  test("manager (not owner) → 403", async () => {
    mockUserId = MANAGER_ID;
    const club = await createClub(OWNER_ID, [MANAGER_ID]);
    const res = await POST(mockReq({ name: "T", date: "2026-01-01", gameTypes: ["mens_singles"] }), { params: { id: club._id.toString() } });
    expect(res.status).toBe(403);
  });

  test("non-member → 403", async () => {
    mockUserId = "cccccccccccccccccccccccc";
    const club = await createClub(OWNER_ID);
    const res = await POST(mockReq({ name: "T", date: "2026-01-01", gameTypes: ["mens_singles"] }), { params: { id: club._id.toString() } });
    expect(res.status).toBe(403);
  });

  test("owner on free plan → 402", async () => {
    const club = await createClub(OWNER_ID, [], "free", "active");
    const res = await POST(mockReq({ name: "T", date: "2026-01-01", gameTypes: ["mens_singles"] }), { params: { id: club._id.toString() } });
    expect(res.status).toBe(402);
  });

  test("owner on trial → 201", async () => {
    const club = await createClub(OWNER_ID, [], "free", "trial");
    const res = await POST(mockReq({ name: "Tournoi", date: "2026-06-01", gameTypes: ["mens_singles"] }), { params: { id: club._id.toString() } });
    expect(res.status).toBe(201);
  });

  test("owner on active club plan → 201", async () => {
    const club = await createClub(OWNER_ID);
    const res = await POST(mockReq({ name: "T2", date: "2026-06-01", gameTypes: ["mens_singles"] }), { params: { id: club._id.toString() } });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.tournament.status).toBe("draft");
    expect(data.tournament.createdBy.toString()).toBe(OWNER_ID);
  });

  test("missing name → 400", async () => {
    const club = await createClub(OWNER_ID);
    const res = await POST(mockReq({ date: "2026-06-01", gameTypes: ["mens_singles"] }), { params: { id: club._id.toString() } });
    expect(res.status).toBe(400);
  });

  test("empty gameTypes → 400", async () => {
    const club = await createClub(OWNER_ID);
    const res = await POST(mockReq({ name: "T", date: "2026-06-01", gameTypes: [] }), { params: { id: club._id.toString() } });
    expect(res.status).toBe(400);
  });
});

import { POST, GET } from "@/app/api/clubs/route";
import mongoose from "mongoose";

const USER_OWNER_ID = "eeeeeeeeeeeeeeeeeeeeeeee";
const U1_ID         = "111111111111111111111111";
const U2_ID         = "222222222222222222222222";

let mockUserId = USER_OWNER_ID;

jest.mock("@/lib/auth", () => ({ auth: jest.fn().mockImplementation(() => Promise.resolve({ user: { id: mockUserId } })) }));

function mockReq(body?: Record<string, unknown>, searchParams?: Record<string, string>) {
  const url = "http://localhost/api/clubs" + (searchParams ? "?" + new URLSearchParams(searchParams).toString() : "");
  return {
    json: async () => body ?? {},
    url,
  } as unknown as Request;
}

describe("POST /api/clubs", () => {
  beforeEach(() => { mockUserId = USER_OWNER_ID; });

  test("unauthenticated → 401", async () => {
    mockUserId = "";
    const res = await POST(mockReq({ name: "Test Club" }));
    expect(res.status).toBe(401);
  });

  test("authenticated + valid body → 201, Club created, Player.homeClub set", async () => {
    const Player = (await import("@/models/Player")).default;
    const player = await Player.create({
      userRef: new mongoose.Types.ObjectId(USER_OWNER_ID),
      fullName: "Owner Name",
    });

    const res = await POST(mockReq({ name: "My Club" }));
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.club.name).toBe("My Club");

    const updatedPlayer = await Player.findById(player._id).lean();
    expect(updatedPlayer?.homeClub?.toString()).toBe(data.club._id.toString());
  });

  test("duplicate club name → 409", async () => {
    await POST(mockReq({ name: "DupClub" }));
    const res = await POST(mockReq({ name: "DupClub" }));
    expect(res.status).toBe(409);
  });
});

describe("GET /api/clubs", () => {
  test("returns clubs (no search)", async () => {
    const { Club } = await import("@/models/Club");
    await Club.create({ name: "Alpha Club", adminUser: new mongoose.Types.ObjectId(U1_ID), plan: "free" as const, subscriptionStatus: "active" as const });
    await Club.create({ name: "Beta Club",  adminUser: new mongoose.Types.ObjectId(U2_ID), plan: "free" as const, subscriptionStatus: "active" as const });
    const res = await GET(mockReq());
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.clubs.length).toBeGreaterThanOrEqual(2);
  });

  test("search returns matching clubs case-insensitively", async () => {
    const { Club } = await import("@/models/Club");
    await Club.create({ name: "Searchable Club", adminUser: new mongoose.Types.ObjectId(U1_ID), plan: "free" as const, subscriptionStatus: "active" as const });
    const res = await GET(mockReq(undefined, { search: "searchable" }));
    const data = await res.json();
    expect(data.clubs.some((c: { name: string }) => c.name === "Searchable Club")).toBe(true);
  });
});

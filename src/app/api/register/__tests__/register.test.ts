import { POST } from "@/app/api/register/route";
// import { NextResponse } from "next/server";

jest.mock("@/lib/resend", () => ({ sendInviteEmail: jest.fn().mockResolvedValue({ success: true }) }));
jest.mock("@/lib/rate-limit", () => ({ checkRateLimit: jest.fn().mockReturnValue(true) }));

function mockReq(body: Record<string, unknown>) {
  return {
    headers: { get: () => "127.0.0.1" },
    json: async () => body,
  } as unknown as Request;
}

describe("POST /api/register", () => {
  test("valid registration → 201, User + Player created", async () => {
    const res = await POST(mockReq({ email: "test@example.com", password: "password1", name: "Jane", surname: "Doe" }));
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.user.email).toBe("test@example.com");
  });

  test("missing required fields → 400", async () => {
    const res = await POST(mockReq({ email: "test@example.com" }));
    expect(res.status).toBe(400);
  });

  test("password too short → 400", async () => {
    const res = await POST(mockReq({ email: "b@b.com", password: "abc", name: "A", surname: "B" }));
    expect(res.status).toBe(400);
  });

  test("duplicate email → 409", async () => {
    await POST(mockReq({ email: "dup@dup.com", password: "password1", name: "A", surname: "B" }));
    const res = await POST(mockReq({ email: "dup@dup.com", password: "password1", name: "A", surname: "B" }));
    expect(res.status).toBe(409);
  });

  test("invalid username format → 400", async () => {
    const res = await POST(mockReq({ email: "u@u.com", password: "password1", name: "A", surname: "B", username: "a b" }));
    expect(res.status).toBe(400);
  });

  test("valid username → saved lowercase", async () => {
    const res = await POST(mockReq({ email: "user@user.com", password: "password1", name: "A", surname: "B", username: "MYHANDLE" }));
    expect(res.status).toBe(201);
    const User = (await import("@/models/User")).default;
    const u = await User.findOne({ email: "user@user.com" }).lean();
    expect(u?.username).toBe("myhandle");
  });

  test("duplicate username → 409", async () => {
    await POST(mockReq({ email: "x1@x.com", password: "password1", name: "A", surname: "B", username: "samename" }));
    const res = await POST(mockReq({ email: "x2@x.com", password: "password1", name: "A", surname: "B", username: "samename" }));
    expect(res.status).toBe(409);
  });

  test("valid invite token → ghost Player linked to new User", async () => {
    const Player = (await import("@/models/Player")).default;
    const ghost = await Player.create({ fullName: "Ghost User", inviteToken: "tok123", inviteAccepted: false });
    const res = await POST(mockReq({ email: "invited@user.com", password: "password1", name: "Ghost", surname: "User", inviteToken: "tok123" }));
    expect(res.status).toBe(201);
    const updated = await Player.findById(ghost._id).lean();
    expect(updated?.inviteAccepted).toBe(true);
    expect(updated?.inviteToken).toBeFalsy();
  });
});

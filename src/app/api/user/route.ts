import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Player from "@/models/Player";

export async function PATCH(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, surname } = await request.json();
    if (!name?.trim() || !surname?.trim()) {
      return NextResponse.json({ error: "Name and surname are required" }, { status: 400 });
    }

    await connectToDatabase();

    const user = await User.findById(session.user.id);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    user.name = name.trim();
    user.surname = surname.trim();
    await user.save();

    return NextResponse.json({ success: true, name: user.name, surname: user.surname });
  } catch (error) {
    console.error("[PATCH USER ERROR]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    // Delete all player records owned by this user (do NOT delete matches)
    await Player.deleteMany({ userRef: session.user.id });
    await User.findByIdAndDelete(session.user.id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE USER ERROR]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

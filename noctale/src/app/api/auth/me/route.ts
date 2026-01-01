import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongoose";
import User from "@/models/User";
import { getTokenFromCookie, verifyToken } from "@/lib/auth";

export async function GET() {
  try {
    const token = await getTokenFromCookie();
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyToken(token);
    await connectDB();

    const user = await User.findById(payload.sub);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      id: user._id.toString(),
      role: user.role,
      email: user.email,
      displayName: user.displayName,
    });
  } catch (error) {
    console.error("Me error:", error);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}


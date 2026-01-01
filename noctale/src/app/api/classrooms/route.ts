import { NextRequest, NextResponse } from "next/server";
import { requireTeacher } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import Classroom from "@/models/Classroom";

// Generate a unique invite code
function generateInviteCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireTeacher(req);
    await connectDB();

    const body = await req.json();
    const { name, gradeBand } = body;

    if (!name || !gradeBand) {
      return NextResponse.json(
        { error: "name and gradeBand are required" },
        { status: 400 }
      );
    }

    // Generate a unique invite code
    let inviteCode = generateInviteCode();
    let attempts = 0;
    while (await Classroom.findOne({ inviteCode }) && attempts < 10) {
      inviteCode = generateInviteCode();
      attempts++;
    }

    if (attempts >= 10) {
      return NextResponse.json(
        { error: "Failed to generate unique invite code. Please try again." },
        { status: 500 }
      );
    }

    // Create classroom
    const classroom = await Classroom.create({
      teacherId: user.sub,
      name,
      gradeBand,
      inviteCode,
    });

    return NextResponse.json(
      {
        id: classroom._id.toString(),
        name: classroom.name,
        gradeBand: classroom.gradeBand,
        inviteCode: classroom.inviteCode,
        createdAt: classroom.createdAt,
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Create classroom error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


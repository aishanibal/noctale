import { NextRequest, NextResponse } from "next/server";
import { requireGuardian } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import Classroom from "@/models/Classroom";
import Membership from "@/models/Membership";
import Child from "@/models/Child";
import User from "@/models/User";

export async function POST(req: NextRequest) {
  try {
    const user = await requireGuardian(req);
    await connectDB();

    const body = await req.json();
    const { childId, inviteCode } = body;

    if (!childId || !inviteCode) {
      return NextResponse.json(
        { error: "childId and inviteCode are required" },
        { status: 400 }
      );
    }

    // Verify child belongs to user
    const child = await Child.findOne({
      _id: childId,
      userId: user.sub,
    });

    if (!child) {
      return NextResponse.json(
        { error: "Child not found or access denied" },
        { status: 404 }
      );
    }

    // Find classroom by invite code
    const classroom = await Classroom.findOne({ inviteCode });
    if (!classroom) {
      return NextResponse.json(
        { error: "Invalid invite code" },
        { status: 404 }
      );
    }

    // Check if already a member
    const existingMembership = await Membership.findOne({
      classroomId: classroom._id,
      childId: child._id,
    });

    if (existingMembership) {
      return NextResponse.json(
        { error: "Child is already a member of this classroom" },
        { status: 409 }
      );
    }

    // Create membership
    await Membership.create({
      classroomId: classroom._id,
      childId: child._id,
    });

    // Fetch teacher info separately
    const teacher = await User.findById(classroom.teacherId).lean() as any;

    return NextResponse.json({
      success: true,
      classroom: {
        id: classroom._id.toString(),
        name: classroom.name,
        gradeBand: classroom.gradeBand,
        teacherName: teacher?.displayName || null,
        teacherEmail: teacher?.email || null,
      },
    });
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Join classroom error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


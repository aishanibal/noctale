import { NextRequest, NextResponse } from "next/server";
import { requireTeacher } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import Classroom from "@/models/Classroom";
import Child from "@/models/Child";
import Membership from "@/models/Membership";
import ChildNote from "@/models/ChildNote";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ classroomId: string }> }
) {
  try {
    const user = await requireTeacher(req);
    await connectDB();

    const { classroomId } = await params;

    // Verify classroom belongs to teacher
    const classroom = await Classroom.findOne({
      _id: classroomId,
      teacherId: user.sub,
    });

    if (!classroom) {
      return NextResponse.json(
        { error: "Classroom not found or access denied" },
        { status: 404 }
      );
    }

    const body = await req.json();
    const { childId, note } = body;

    if (!childId || !note) {
      return NextResponse.json(
        { error: "childId and note are required" },
        { status: 400 }
      );
    }

    // Verify child is in this classroom
    const membership = await Membership.findOne({
      classroomId: classroom._id,
      childId: childId,
    });

    if (!membership) {
      return NextResponse.json(
        { error: "Child is not in this classroom" },
        { status: 404 }
      );
    }

    // Create or update note
    const existingNote = await ChildNote.findOne({
      childId: childId,
      classroomId: classroom._id,
    });

    let childNote;
    if (existingNote) {
      existingNote.note = note;
      existingNote.updatedAt = new Date();
      await existingNote.save();
      childNote = existingNote;
    } else {
      childNote = await ChildNote.create({
        childId: childId,
        classroomId: classroom._id,
        teacherId: user.sub,
        note: note,
      });
    }

    return NextResponse.json(
      {
        id: childNote._id.toString(),
        note: childNote.note,
        updatedAt: childNote.updatedAt,
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Save teacher note error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


import { NextRequest, NextResponse } from "next/server";
import { requireTeacher } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import Classroom from "@/models/Classroom";
import Membership from "@/models/Membership";
import Child from "@/models/Child";
import Story from "@/models/Story";
import ChildNote from "@/models/ChildNote";

export async function GET(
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
    }).lean() as any;

    if (!classroom) {
      return NextResponse.json(
        { error: "Classroom not found or access denied" },
        { status: 404 }
      );
    }

    // Get all memberships for this classroom
    const memberships = await Membership.find({
      classroomId: classroom._id,
    }).lean() as any;

    // Get children and their stories with reports, plus teacher notes
    const students = await Promise.all(
      memberships.map(async (membership) => {
        const child = await Child.findById(membership.childId).lean() as any;
        if (!child) return null;

        // Get all stories for this child that have reports
        const stories = await Story.find({
          childId: child._id,
          reportUrl: { $exists: true, $ne: null },
        })
          .sort({ createdAt: -1 })
          .lean() as any;

        // Get teacher note for this child in this classroom
        const note = await ChildNote.findOne({
          childId: child._id,
          classroomId: classroom._id,
        }).lean() as any;

        return {
          id: child._id.toString(),
          firstName: child.firstName,
          grade: child.grade,
          reports: stories.map((story: any) => ({
            id: story._id.toString(),
            reportUrl: story.reportUrl,
            moralTags: story.moralTags || [],
            tone: story.tone,
            createdAt: story.createdAt,
          })),
          teacherNote: note
            ? {
                id: note._id.toString(),
                note: note.note,
                updatedAt: note.updatedAt,
              }
            : null,
        };
      })
    );

    // Filter out null children
    const validStudents = students.filter((s) => s !== null);

    return NextResponse.json({
      classroom: {
        id: classroom._id.toString(),
        name: classroom.name,
        gradeBand: classroom.gradeBand,
        inviteCode: classroom.inviteCode,
        pdfUrl: classroom.pdfUrl || null,
        createdAt: classroom.createdAt,
      },
      students: validStudents,
    });
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Get classroom error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


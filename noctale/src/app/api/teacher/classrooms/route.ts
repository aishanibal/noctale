import { NextRequest, NextResponse } from "next/server";
import { requireTeacher } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import Classroom from "@/models/Classroom";
import Membership from "@/models/Membership";
import Child from "@/models/Child";
import Story from "@/models/Story";

export async function GET(req: NextRequest) {
  try {
    const user = await requireTeacher(req);
    await connectDB();

    // Get all classrooms for this teacher
    const classrooms = await Classroom.find({ teacherId: user.sub })
      .sort({ createdAt: -1 })
      .lean() as any;

    // For each classroom, get students and their reports
    const classroomsWithStudents = await Promise.all(
      classrooms.map(async (classroom) => {
        // Get all memberships for this classroom
        const memberships = await Membership.find({
          classroomId: classroom._id,
        }).lean() as any;

        // Get children and their stories with reports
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
            };
          })
        );

        // Filter out null children
        const validStudents = students.filter((s) => s !== null);

        return {
          id: classroom._id.toString(),
          name: classroom.name,
          gradeBand: classroom.gradeBand,
          inviteCode: classroom.inviteCode,
          students: validStudents,
        };
      })
    );

    return NextResponse.json(classroomsWithStudents);
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Get teacher classrooms error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


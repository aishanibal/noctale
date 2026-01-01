import { NextRequest, NextResponse } from "next/server";
import { requireGuardian } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import Child from "@/models/Child";
import Story from "@/models/Story";
import Drawing from "@/models/Drawing";
import Membership from "@/models/Membership";
import Classroom from "@/models/Classroom";
import User from "@/models/User";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ childId: string }> }
) {
  try {
    const user = await requireGuardian(req);
    await connectDB();

    const { childId } = await params;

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

    // Get all stories for this child with drawings
    const stories = await Story.find({ childId })
      .sort({ createdAt: -1 })
      .lean();

    const storiesWithDrawings = await Promise.all(
      stories.map(async (story: any) => {
        const drawing = await Drawing.findById(story.drawingId).lean();
        return {
          id: story._id.toString(),
          moralTags: story.moralTags || [],
          tone: story.tone,
          pages: story.pages || [],
          drawingUrl: (drawing as any)?.fileUrl,
          drawingId: story.drawingId.toString(),
          createdAt: story.createdAt,
        };
      })
    );

    // Get classroom membership
    const membership = await Membership.findOne({ childId }).lean() as any;
    
    console.log("Membership lookup for childId:", childId);
    console.log("Membership found:", membership);
    
    let classroomInfo = null;
    if (membership && membership.classroomId) {
      // Fetch classroom
      const classroom = await Classroom.findById(membership.classroomId).lean() as any;
      
      console.log("Classroom found:", {
        id: classroom?._id?.toString(),
        name: classroom?.name,
        teacherId: classroom?.teacherId,
        teacherIdString: classroom?.teacherId?.toString(),
        teacherIdType: typeof classroom?.teacherId,
      });
      
      if (classroom && classroom.teacherId) {
        // Convert teacherId to string if it's an ObjectId
        const teacherIdString = classroom.teacherId.toString();
        console.log("Looking up teacher with ID:", teacherIdString);
        
        // Fetch teacher directly using the teacherId
        const teacher = await User.findById(teacherIdString).lean() as any;
        
        console.log("Teacher found:", {
          id: teacher?._id?.toString(),
          displayName: teacher?.displayName,
          email: teacher?.email,
          fullTeacher: teacher,
        });
        
        if (!teacher) {
          console.error("Teacher not found for ID:", teacherIdString);
        }
        
        classroomInfo = {
          id: classroom._id.toString(),
          name: classroom.name,
          gradeBand: classroom.gradeBand,
          teacherName: teacher?.displayName || null,
          teacherEmail: teacher?.email || null,
        };
        
        console.log("Classroom info being returned:", classroomInfo);
      } else {
        console.log("Classroom found but no teacherId:", classroom);
      }
    } else {
      console.log("No membership found for childId:", childId);
    }

    return NextResponse.json({
      child: {
        id: child._id.toString(),
        firstName: child.firstName,
        grade: child.grade,
        createdAt: child.createdAt,
      },
      stories: storiesWithDrawings,
      classroom: classroomInfo,
    });
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Get child dashboard error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


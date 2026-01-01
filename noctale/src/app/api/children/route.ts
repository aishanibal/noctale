import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongoose";
import Child from "@/models/Child";
import Story from "@/models/Story";
import Drawing from "@/models/Drawing";
import { requireGuardian } from "@/lib/auth-helpers";

export async function GET(req: NextRequest) {
  try {
    const user = await requireGuardian(req);
    await connectDB();

    const children = await Child.find({ userId: user.sub }).sort({
      createdAt: -1,
    });

    // Get recent stories for each child
    const childrenWithStories = await Promise.all(
      children.map(async (child) => {
        const recentStories = await Story.find({ childId: child._id })
          .sort({ createdAt: -1 })
          .limit(3)
          .lean();

        // Fetch drawing URLs for stories
        const storiesWithDrawings = await Promise.all(
          recentStories.map(async (story) => {
            const drawing = await Drawing.findById(story.drawingId).lean();
            return {
              id: story._id.toString(),
              moralTags: story.moralTags || [],
              tone: story.tone,
              pages: story.pages || [],
              drawingUrl: drawing?.fileUrl,
              createdAt: story.createdAt,
            };
          })
        );

        return {
          id: child._id.toString(),
          firstName: child.firstName,
          grade: child.grade,
          createdAt: child.createdAt,
          recentStories: storiesWithDrawings,
        };
      })
    );

    return NextResponse.json(childrenWithStories);
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Get children error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireGuardian(req);
    await connectDB();

    const body = await req.json();
    const { firstName, grade } = body;

    if (!firstName || !grade) {
      return NextResponse.json(
        { error: "First name and grade are required" },
        { status: 400 }
      );
    }

    const child = await Child.create({
      userId: user.sub,
      firstName,
      grade,
    });

    return NextResponse.json(
      {
        id: child._id.toString(),
        firstName: child.firstName,
        grade: child.grade,
        createdAt: child.createdAt,
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Create child error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


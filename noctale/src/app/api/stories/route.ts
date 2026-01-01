import { NextRequest, NextResponse } from "next/server";
import { requireGuardian } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import Story from "@/models/Story";
import Child from "@/models/Child";
import Drawing from "@/models/Drawing";

export async function POST(req: NextRequest) {
  try {
    const user = await requireGuardian(req);
    await connectDB();

    const body = await req.json();
    const { childId, drawingId, moralTags, tone, classroomId } = body;

    if (!childId || !drawingId || !moralTags || !Array.isArray(moralTags) || !tone) {
      return NextResponse.json(
        { error: "childId, drawingId, moralTags (array), and tone are required" },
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

    // Verify drawing belongs to child
    const drawing = await Drawing.findOne({
      _id: drawingId,
      childId,
    });

    if (!drawing) {
      return NextResponse.json(
        { error: "Drawing not found or access denied" },
        { status: 404 }
      );
    }

    // Create story
    const story = await Story.create({
      childId,
      drawingId,
      classroomId: classroomId || undefined,
      moralTags,
      tone,
      pages: [],
    });

    return NextResponse.json(
      {
        id: story._id.toString(),
        childId: story.childId.toString(),
        drawingId: story.drawingId.toString(),
        moralTags: story.moralTags,
        tone: story.tone,
        pages: story.pages,
        createdAt: story.createdAt,
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Create story error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


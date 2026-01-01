import { NextRequest, NextResponse } from "next/server";
import { requireGuardian } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import Story from "@/models/Story";
import Drawing from "@/models/Drawing";
import Child from "@/models/Child";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ storyId: string }> }
) {
  try {
    const user = await requireGuardian(req);
    await connectDB();

    const { storyId } = await params;

    // Find the story
    const story = await Story.findById(storyId).lean();
    if (!story) {
      return NextResponse.json(
        { error: "Story not found" },
        { status: 404 }
      );
    }

    // Verify child belongs to user
    const child = await Child.findOne({
      _id: story.childId,
      userId: user.sub,
    });

    if (!child) {
      return NextResponse.json(
        { error: "Access denied" },
        { status: 403 }
      );
    }

    // Get drawing
    const drawing = await Drawing.findById(story.drawingId).lean();

    return NextResponse.json({
      id: story._id.toString(),
      moralTags: story.moralTags || [],
      tone: story.tone,
      pages: story.pages || [],
      drawingUrl: drawing?.fileUrl,
      drawingId: story.drawingId.toString(),
      createdAt: story.createdAt,
    });
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Get story error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ storyId: string }> }
) {
  try {
    const user = await requireGuardian(req);
    await connectDB();

    const { storyId } = await params;

    // Find the story and verify child belongs to user
    const story = await Story.findById(storyId);
    if (!story) {
      return NextResponse.json(
        { error: "Story not found" },
        { status: 404 }
      );
    }

    // Verify child belongs to user
    const child = await Child.findOne({
      _id: story.childId,
      userId: user.sub,
    });

    if (!child) {
      return NextResponse.json(
        { error: "Access denied" },
        { status: 403 }
      );
    }

    // Delete the story
    await Story.deleteOne({ _id: storyId });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Delete story error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

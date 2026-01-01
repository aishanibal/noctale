import { NextRequest, NextResponse } from "next/server";
import { requireGuardian } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import Drawing from "@/models/Drawing";
import Child from "@/models/Child";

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

    // Get drawings for this child
    const drawings = await Drawing.find({
      childId,
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      drawings.map((drawing: any) => ({
        id: drawing._id.toString(),
        childId: drawing.childId.toString(),
        fileUrl: drawing.fileUrl,
        bucket: drawing.bucket,
        key: drawing.key,
        contentType: drawing.contentType,
        referenceImageUrl: drawing.referenceImageUrl || null,
        createdAt: drawing.createdAt,
      }))
    );
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Get drawings error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


import { NextRequest, NextResponse } from "next/server";
import { requireGuardian } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import Drawing from "@/models/Drawing";
import Child from "@/models/Child";
import { getPublicUrl } from "@/lib/gcs";

export async function POST(req: NextRequest) {
  try {
    const user = await requireGuardian(req);
    await connectDB();

    const body = await req.json();
    const { childId, bucket, key, contentType } = body;

    if (!childId || !bucket || !key) {
      return NextResponse.json(
        { error: "childId, bucket, and key are required" },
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

    // Create drawing record
    console.log("Creating drawing record:", { childId, bucket, key });
    const drawing = await Drawing.create({
      childId,
      bucket,
      key,
      fileUrl: getPublicUrl(key),
      contentType: contentType || "image/jpeg",
    });

    console.log("Drawing created:", {
      id: drawing._id.toString(),
      fileUrl: drawing.fileUrl,
    });

    return NextResponse.json(
      {
        id: drawing._id.toString(),
        childId: drawing.childId.toString(),
        fileUrl: drawing.fileUrl,
        bucket: drawing.bucket,
        key: drawing.key,
        createdAt: drawing.createdAt,
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Save drawing error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


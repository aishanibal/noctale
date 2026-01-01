import { NextRequest, NextResponse } from "next/server";
import { requireGuardian } from "@/lib/auth-helpers";
import { generateSignedUrl } from "@/lib/gcs";
import { connectDB } from "@/lib/mongoose";
import Child from "@/models/Child";

export async function POST(req: NextRequest) {
  try {
    const user = await requireGuardian(req);
    await connectDB();

    const body = await req.json();
    const { childId, fileName, contentType } = body;

    if (!childId || !fileName) {
      return NextResponse.json(
        { error: "childId and fileName are required" },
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

    // Generate unique file name
    const timestamp = Date.now();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
    const key = `drawings/${user.sub}/${childId}/${timestamp}_${sanitizedFileName}`;
    const bucket = process.env.GCS_BUCKET_NAME!;

    // Generate signed URL
    console.log("Generating signed URL for:", { key, bucket, contentType });
    const signedUrl = await generateSignedUrl(
      key,
      contentType || "image/jpeg"
    );

    console.log("Signed URL generated successfully");
    return NextResponse.json({
      signedUrl,
      bucket,
      key,
    });
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Generate upload URL error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


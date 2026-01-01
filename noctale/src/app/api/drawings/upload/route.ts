import { NextRequest, NextResponse } from "next/server";
import { requireGuardian } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import { getStorage } from "@/lib/gcs";
import Drawing from "@/models/Drawing";
import Child from "@/models/Child";
import { getSignedReadUrl } from "@/lib/gcs";

export async function POST(req: NextRequest) {
  try {
    // Authenticate user first
    let user;
    try {
      user = await requireGuardian(req);
    } catch (authError: any) {
      console.error("Authentication error:", authError);
      return NextResponse.json(
        { error: authError.message || "Unauthorized" },
        { status: 401 }
      );
    }

    // Connect to database
    try {
      await connectDB();
    } catch (dbError: any) {
      console.error("Database connection error:", dbError);
      return NextResponse.json(
        { error: "Database connection failed: " + (dbError.message || "Unknown error") },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const childId = formData.get("childId") as string;

    if (!file || !childId) {
      return NextResponse.json(
        { error: "File and childId are required" },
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

    // Generate unique file name - all drawings go under drawings/ folder
    const timestamp = Date.now();
    const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const key = `drawings/${timestamp}_${sanitizedFileName}`;
    const bucket = process.env.GCS_BUCKET_NAME;

    if (!bucket) {
      console.error("GCS_BUCKET_NAME is not set");
      return NextResponse.json(
        { error: "GCS configuration error: GCS_BUCKET_NAME environment variable is required" },
        { status: 500 }
      );
    }

    // Upload to GCS
    let storage;
    try {
      storage = getStorage();
    } catch (storageError: any) {
      console.error("GCS storage initialization error:", storageError);
      return NextResponse.json(
        { error: "GCS initialization failed: " + (storageError.message || "Unknown error") },
        { status: 500 }
      );
    }

    const bucketObj = storage.bucket(bucket);
    const fileObj = bucketObj.file(key);

    const buffer = Buffer.from(await file.arrayBuffer());
    await fileObj.save(buffer, {
      contentType: file.type,
      metadata: {
        contentType: file.type,
      },
    });

    // Generate signed URL for reading (valid for 7 days)
    const fileUrl = await getSignedReadUrl(key);

    // Create drawing record
    const drawing = await Drawing.create({
      childId,
      bucket,
      key,
      fileUrl,
      contentType: file.type,
    });

    // Generate reference image asynchronously (don't wait for it)
    // The frontend will poll or we can use webhooks, but for now we'll trigger it from the frontend
    const drawingId = drawing._id.toString();

    return NextResponse.json(
      {
        id: drawingId,
        childId: drawing.childId.toString(),
        fileUrl: drawing.fileUrl,
        bucket: drawing.bucket,
        key: drawing.key,
        createdAt: drawing.createdAt,
        referenceImageUrl: drawing.referenceImageUrl || null,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Upload drawing error:", error);
    
    if (error.message?.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    
    // Handle specific error types
    if (error.message?.includes("GCS_BUCKET_NAME")) {
      return NextResponse.json(
        { error: "GCS configuration error: " + error.message },
        { status: 500 }
      );
    }
    
    if (error.message?.includes("MONGODB_URI")) {
      return NextResponse.json(
        { error: "Database configuration error: " + error.message },
        { status: 500 }
      );
    }
    
    // Return detailed error message for debugging
    const errorMessage = error.message || "Internal server error";
    const errorStack = process.env.NODE_ENV === "development" ? error.stack : undefined;
    
    return NextResponse.json(
      { 
        error: errorMessage,
        ...(errorStack && { stack: errorStack })
      },
      { status: 500 }
    );
  }
}


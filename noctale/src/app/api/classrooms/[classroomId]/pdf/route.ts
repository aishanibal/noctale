import { NextRequest, NextResponse } from "next/server";
import { requireTeacher } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import { getStorage, getSignedReadUrl } from "@/lib/gcs";
import Classroom from "@/models/Classroom";

export async function POST(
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
    });

    if (!classroom) {
      return NextResponse.json(
        { error: "Classroom not found or access denied" },
        { status: 404 }
      );
    }

    console.log("Classroom found:", {
      id: classroom._id.toString(),
      name: classroom.name,
      currentPdfUrl: classroom.pdfUrl,
    });

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { error: "File is required" },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { error: "Only PDF files are allowed" },
        { status: 400 }
      );
    }

    // Use consistent filename in classrooms folder
    // Format: classrooms/{classroomId}/planner.pdf
    const key = `classrooms/${classroomId}/planner.pdf`;
    const bucket = process.env.GCS_BUCKET_NAME!;

    // Upload to GCS
    const storage = getStorage();
    const bucketObj = storage.bucket(bucket);
    const fileObj = bucketObj.file(key);

    // Delete old file if it exists (for updates)
    try {
      const [exists] = await fileObj.exists();
      if (exists) {
        await fileObj.delete();
      }
    } catch (error) {
      // File doesn't exist, that's fine
      console.log("No existing planner to delete");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    await fileObj.save(buffer, {
      contentType: file.type,
      metadata: {
        contentType: file.type,
      },
    });

    // Generate signed URL for reading (valid for 7 days)
    const pdfUrl = await getSignedReadUrl(key);

    console.log("Generated PDF URL:", pdfUrl);
    console.log("Updating classroom with pdfUrl:", { classroomId, pdfUrl });

    // Update classroom with PDF URL - use the document we already have
    classroom.pdfUrl = pdfUrl;
    await classroom.save();

    console.log("Saved classroom pdfUrl:", classroom.pdfUrl);
    console.log("Classroom document after save:", {
      id: classroom._id.toString(),
      name: classroom.name,
      pdfUrl: classroom.pdfUrl,
    });

    // Double-check by fetching fresh from database
    const verifyClassroom = await Classroom.findById(classroomId);
    console.log("Verification - classroom pdfUrl from DB:", verifyClassroom?.pdfUrl);

    return NextResponse.json(
      {
        success: true,
        pdfUrl: classroom.pdfUrl,
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Upload classroom PDF error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


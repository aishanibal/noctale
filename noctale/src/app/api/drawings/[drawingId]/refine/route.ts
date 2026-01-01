import { NextRequest, NextResponse } from "next/server";
import { requireGuardian } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import { getStorage, getSignedReadUrl } from "@/lib/gcs";
import Drawing from "@/models/Drawing";
import Child from "@/models/Child";

const PYTHON_API_URL = process.env.PYTHON_API_URL || "http://localhost:8000";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ drawingId: string }> }
) {
  try {
    const user = await requireGuardian(req);
    await connectDB();

    const { drawingId } = await params;

    // Get drawing from database
    const drawing = await Drawing.findById(drawingId);
    if (!drawing) {
      return NextResponse.json(
        { error: "Drawing not found" },
        { status: 404 }
      );
    }

    // Verify child belongs to user
    const child = await Child.findOne({
      _id: drawing.childId,
      userId: user.sub,
    });

    if (!child) {
      return NextResponse.json(
        { error: "Child not found or access denied" },
        { status: 404 }
      );
    }

    // If reference image already exists, return it
    if (drawing.referenceImageUrl) {
      return NextResponse.json({
        referenceImageUrl: drawing.referenceImageUrl,
        drawingId: drawing._id.toString(),
      });
    }

    // Download image from GCS
    const storage = getStorage();
    const bucket = storage.bucket(drawing.bucket!);
    const gcsFile = bucket.file(drawing.key!);
    const [imageBuffer] = await gcsFile.download();

    // Convert Buffer to Uint8Array for File constructor
    const uint8Array = new Uint8Array(imageBuffer);

    // Create a File from the buffer for FormData (Node.js 18+)
    const file = new File([uint8Array], "drawing.png", {
      type: drawing.contentType || "image/png",
    });

    // Create FormData - only send the image, everything else is set in Python API
    const formData = new FormData();
    formData.append("image", file);

    const pythonApiUrl = `${PYTHON_API_URL}/api/refine-image`;
    
    console.log("Calling Python API to refine image:", pythonApiUrl);
    
    const refineResponse = await fetch(pythonApiUrl, {
      method: "POST",
      body: formData,
    });

    if (!refineResponse.ok) {
      let errorDetails: any = {};
      try {
        const errorText = await refineResponse.text();
        errorDetails = errorText;
        try {
          // Try to parse as JSON
          errorDetails = JSON.parse(errorText);
        } catch {
          // Keep as text if not JSON
        }
      } catch (e) {
        errorDetails = { status: refineResponse.status, statusText: refineResponse.statusText };
      }
      
      console.error("Python API error:", {
        status: refineResponse.status,
        statusText: refineResponse.statusText,
        url: pythonApiUrl,
        details: errorDetails,
      });
      
      // Provide helpful error message
      let errorMessage = "Failed to refine image.";
      if (refineResponse.status === 404) {
        errorMessage = `Python API endpoint not found. Please ensure:
1. The Python API server is running at ${PYTHON_API_URL}
2. The /api/refine-image endpoint exists
3. The server has been restarted after adding the endpoint`;
      } else if (refineResponse.status === 500) {
        errorMessage = "Python API server error. Check the Python API logs for details.";
      }
      
      return NextResponse.json(
        { 
          error: errorMessage,
          status: refineResponse.status,
          details: errorDetails,
        },
        { status: 500 }
      );
    }

    const refineData = await refineResponse.json();

    // Get the refined image (it should be base64)
    if (!refineData.image_base64) {
      return NextResponse.json(
        { error: "No refined image returned from API" },
        { status: 500 }
      );
    }

    // Convert base64 to buffer
    const refinedImageBuffer = Buffer.from(refineData.image_base64, "base64");

    // Upload refined image to GCS
    const timestamp = Date.now();
    const refinedKey = `drawings/refined/${timestamp}_${drawing.key?.split("/").pop() || "refined.png"}`;
    const refinedFile = bucket.file(refinedKey);

    await refinedFile.save(refinedImageBuffer, {
      contentType: "image/png",
      metadata: {
        contentType: "image/png",
      },
    });

    // Generate signed URL for reading
    const refinedImageUrl = await getSignedReadUrl(refinedKey);

    // Update drawing with reference image
    drawing.referenceImageUrl = refinedImageUrl;
    drawing.referenceImageKey = refinedKey;
    await drawing.save();

    return NextResponse.json({
      referenceImageUrl: refinedImageUrl,
      drawingId: drawing._id.toString(),
    });
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Refine image error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}


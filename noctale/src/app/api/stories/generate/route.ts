import { NextRequest, NextResponse } from "next/server";
import { requireGuardian } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import Drawing from "@/models/Drawing";
import Child from "@/models/Child";
import Membership from "@/models/Membership";
import Story from "@/models/Story";

const PYTHON_API_URL = process.env.PYTHON_API_URL || "http://localhost:8000";

export async function POST(req: NextRequest) {
  try {
    const user = await requireGuardian(req);
    await connectDB();

    const body = await req.json();
    const { drawingId, referenceImageUrl, topic, grade, numPages, moralTags: moralTagsParam } = body;

    if (!drawingId || !referenceImageUrl || !topic || !grade || !numPages) {
      return NextResponse.json(
        { error: "Missing required parameters: drawingId, referenceImageUrl, topic, grade, numPages" },
        { status: 400 }
      );
    }

    // Verify drawing belongs to user
    const drawing = await Drawing.findById(drawingId);
    if (!drawing) {
      return NextResponse.json(
        { error: "Drawing not found" },
        { status: 404 }
      );
    }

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

    // Download reference image from URL (should be a signed URL or public URL)
    let imageBuffer: Buffer;
    try {
      // Fetch the image from the URL
      const imageResponse = await fetch(referenceImageUrl);
      if (!imageResponse.ok) {
        throw new Error(`Failed to fetch reference image: ${imageResponse.statusText}`);
      }
      const arrayBuffer = await imageResponse.arrayBuffer();
      imageBuffer = Buffer.from(arrayBuffer);
    } catch (error: any) {
      console.error("Error downloading reference image:", error);
      return NextResponse.json(
        { error: "Failed to download reference image: " + error.message },
        { status: 500 }
      );
    }

    // Convert Buffer to File for FormData
    const uint8Array = new Uint8Array(imageBuffer);
    const file = new File([uint8Array], "reference.png", {
      type: "image/png",
    });

    // Step 1: Generate story using Python API
    const storyFormData = new FormData();
    storyFormData.append("image", file);
    
    const storyUrl = `${PYTHON_API_URL}/api/generate-story?num_pages=${numPages}&topic=${encodeURIComponent(topic)}&grade=${grade}`;
    console.log("Calling Python API to generate story:", storyUrl);

    const storyResponse = await fetch(storyUrl, {
      method: "POST",
      body: storyFormData,
    });

    if (!storyResponse.ok) {
      const errorText = await storyResponse.text();
      console.error("Python API story generation error:", errorText);
      return NextResponse.json(
        { error: "Failed to generate story", details: errorText },
        { status: 500 }
      );
    }

    const storyData = await storyResponse.json();
    console.log("Story generated:", storyData);

    // Step 2: Generate book pages using Python API
    const bookFormData = new FormData();
    bookFormData.append("image", file);
    bookFormData.append("story_data", JSON.stringify(storyData.story));

    const bookUrl = `${PYTHON_API_URL}/api/generate-book`;
    console.log("Calling Python API to generate book:", bookUrl);

    const bookResponse = await fetch(bookUrl, {
      method: "POST",
      body: bookFormData,
    });

    if (!bookResponse.ok) {
      const errorText = await bookResponse.text();
      console.error("Python API book generation error:", errorText);
      return NextResponse.json(
        { error: "Failed to generate book pages", details: errorText },
        { status: 500 }
      );
    }

    const bookData = await bookResponse.json();
    console.log("Book generated:", bookData);

    // Get classroom ID from membership
    let classroomId: string | null = null;
    try {
      const membership = await Membership.findOne({
        childId: drawing.childId,
      }).lean();
      
      if (membership && (membership as any).classroomId) {
        classroomId = (membership as any).classroomId.toString();
        console.log("Found classroom ID:", classroomId);
      } else {
        console.log("No classroom membership found for child");
      }
    } catch (error: any) {
      console.error("Error fetching classroom ID:", error);
      // Don't fail the request if classroom ID lookup fails
    }

    // Parse moral tags
    let moralTags: string[] = [];
    try {
      if (moralTagsParam) {
        if (typeof moralTagsParam === "string") {
          // Try parsing as JSON first, then fallback to comma-separated
          try {
            moralTags = JSON.parse(moralTagsParam);
          } catch {
            moralTags = moralTagsParam.split(",").map((tag: string) => tag.trim());
          }
        } else if (Array.isArray(moralTagsParam)) {
          moralTags = moralTagsParam;
        }
      }
    } catch (error) {
      console.warn("Error parsing moral tags:", error);
    }
    
    // If no moral tags provided, use topic as fallback
    if (moralTags.length === 0) {
      moralTags = [topic];
    }

    // Map pages from Python API format to Story model format
    // Python API returns: { page, story_text, image_url }
    // Story model expects: { page, title, text, imageUrl }
    const mappedPages = bookData.pages.map((page: any) => ({
      page: page.page || 0,
      title: "", // Python API doesn't provide titles, can be empty
      text: page.story_text || "",
      imageUrl: page.image_url || "",
    }));

    // Save story to MongoDB
    let savedStory;
    try {
      savedStory = await Story.create({
        childId: drawing.childId,
        drawingId: drawing._id,
        classroomId: classroomId ? classroomId : undefined,
        moralTags: moralTags,
        tone: "", // We removed tone, but model still has it - set to empty or remove from model later
        pages: mappedPages,
      });
      console.log("Story saved to MongoDB:", savedStory._id.toString());
    } catch (error: any) {
      console.error("Error saving story to MongoDB:", error);
      // Don't fail the request if save fails, but log it
    }

    // Return combined result
    return NextResponse.json({
      success: true,
      story: storyData.story,
      pages: bookData.pages,
      totalPages: bookData.total_pages,
      errors: bookData.errors || null,
      classroomId: classroomId,
      storyId: savedStory ? savedStory._id.toString() : null, // Include saved story ID
    });
  } catch (error: any) {
    console.error("Generate story error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}


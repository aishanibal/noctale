import { NextRequest, NextResponse } from "next/server";
import { requireGuardian } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongoose";
import Child from "@/models/Child";
import Story from "@/models/Story";
import Drawing from "@/models/Drawing";

export async function DELETE(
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

    // Delete all stories associated with this child
    await Story.deleteMany({ childId });

    // Delete all drawings associated with this child
    await Drawing.deleteMany({ childId });

    // Delete the child
    await Child.deleteOne({ _id: childId });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Delete child error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


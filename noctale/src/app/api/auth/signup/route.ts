import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { connectDB } from "@/lib/mongoose";
import User from "@/models/User";
import { signupSchema } from "@/lib/validation";
import { signToken, setAuthCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    await connectDB();

    const body = await req.json();
    const validation = signupSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.issues },
        { status: 400 }
      );
    }

    const { role, email, password, displayName } = validation.data;

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { error: "Email already in use" },
        { status: 409 }
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const user = await User.create({
      role,
      email,
      passwordHash,
      displayName,
    });

    // Generate JWT
    const token = signToken({
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    });

    // Set cookie
    await setAuthCookie(token);

    // Return user (without passwordHash)
    return NextResponse.json(
      {
        id: user._id.toString(),
        role: user.role,
        email: user.email,
        displayName: user.displayName,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Signup error:", error);
    
    // Handle MongoDB connection errors specifically
    if (error instanceof Error) {
      if (error.message.includes("MONGODB_URI") || error.message.includes("MongoDB connection")) {
        return NextResponse.json(
          { 
            error: "Database connection failed",
            message: error.message 
          },
          { status: 503 }
        );
      }
    }
    
    // Return generic error for other cases
    return NextResponse.json(
      { 
        error: "Internal server error",
        message: process.env.NODE_ENV === "development" 
          ? error instanceof Error ? error.message : String(error)
          : undefined
      },
      { status: 500 }
    );
  }
}


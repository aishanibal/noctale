import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { connectDB } from "./mongoose";
import User from "@/models/User";

export interface JWTPayload {
  sub: string;
  role: string;
  email: string;
}

export function signToken(payload: JWTPayload): string {
  const secret = process.env.JWT_SECRET!;
  if (!secret) throw new Error("JWT_SECRET missing");
  return jwt.sign(payload, secret, { expiresIn: "7d" });
}

export function verifyToken(token: string): JWTPayload {
  const secret = process.env.JWT_SECRET!;
  if (!secret) throw new Error("JWT_SECRET missing");
  return jwt.verify(token, secret) as JWTPayload;
}

export async function getTokenFromCookie(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get("auth")?.value || null;
}

export async function setAuthCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set("auth", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 604800, // 7 days
  });
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.set("auth", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser() {
  try {
    const token = await getTokenFromCookie();
    if (!token) return null;

    const payload = verifyToken(token);
    await connectDB();

    const user = await User.findById(payload.sub);
    if (!user) return null;

    return {
      id: user._id.toString(),
      role: user.role,
      email: user.email,
      displayName: user.displayName,
    };
  } catch (error) {
    return null;
  }
}


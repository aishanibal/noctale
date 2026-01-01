import { NextRequest } from "next/server";
import { getTokenFromCookie, verifyToken } from "./auth";

export async function getAuthenticatedUser(req: NextRequest) {
  try {
    const token = await getTokenFromCookie();
    if (!token) return null;

    const payload = verifyToken(token);
    return payload;
  } catch (error) {
    return null;
  }
}

export async function requireGuardian(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user || user.role !== "guardian") {
    throw new Error("Unauthorized: Must be a guardian");
  }
  return user;
}

export async function requireTeacher(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user || user.role !== "teacher") {
    throw new Error("Unauthorized: Must be a teacher");
  }
  return user;
}

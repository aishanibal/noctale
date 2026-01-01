import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ClassroomDashboardClient from "./ClassroomDashboardClient";

export default async function ClassroomDashboardPage({
  params,
}: {
  params: Promise<{ classroomId: string }>;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/signin");
  }

  if (user.role !== "teacher") {
    redirect("/dashboard");
  }

  const { classroomId } = await params;

  return <ClassroomDashboardClient classroomId={classroomId} />;
}


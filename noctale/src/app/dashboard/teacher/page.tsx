import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import TeacherDashboardClient from "./TeacherDashboardClient";

export default async function TeacherDashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/signin");
  }

  if (user.role !== "teacher") {
    redirect("/dashboard");
  }

  return <TeacherDashboardClient />;
}


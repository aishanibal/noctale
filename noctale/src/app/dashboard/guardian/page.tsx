import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import GuardianDashboardClient from "./GuardianDashboardClient";

export default async function GuardianDashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/signin");
  }

  if (user.role !== "guardian") {
    redirect("/dashboard");
  }

  return <GuardianDashboardClient />;
}


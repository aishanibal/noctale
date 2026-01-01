import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ChildDashboardClient from "./ChildDashboardClient";

export default async function ChildDashboardPage({
  params,
}: {
  params: Promise<{ childId: string }>;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/signin");
  }

  if (user.role !== "guardian") {
    redirect("/dashboard");
  }

  const { childId } = await params;

  return <ChildDashboardClient childId={childId} />;
}


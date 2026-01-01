import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import StoryViewClient from "./StoryViewClient";

export default async function StoryViewPage({
  params,
}: {
  params: Promise<{ childId: string; storyId: string }>;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/signin");
  }

  if (user.role !== "guardian") {
    redirect("/dashboard");
  }

  const { childId, storyId } = await params;

  return <StoryViewClient childId={childId} storyId={storyId} />;
}


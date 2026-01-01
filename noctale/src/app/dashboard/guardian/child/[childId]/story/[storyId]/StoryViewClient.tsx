"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import FlipBook, { StoryPage } from "@/components/FlipBook";

interface StoryData {
  id: string;
  moralTags: string[];
  tone: string;
  pages: any[];
  drawingUrl?: string;
  drawingId: string;
  createdAt: string;
}

interface StoryViewClientProps {
  childId: string;
  storyId: string;
}

export default function StoryViewClient({
  childId,
  storyId,
}: StoryViewClientProps) {
  const [story, setStory] = useState<StoryData | null>(null);
  const [childName, setChildName] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStory();
    fetchChildName();
  }, [storyId, childId]);

  const fetchChildName = async () => {
    try {
      const res = await fetch(`/api/children/${childId}/dashboard`);
      if (res.ok) {
        const data = await res.json();
        setChildName(data.child?.firstName || "");
      }
    } catch (error) {
      console.error("Error fetching child:", error);
    }
  };

  const fetchStory = async () => {
    try {
      const res = await fetch(`/api/stories/${storyId}`);
      if (res.ok) {
        const data = await res.json();
        setStory(data);
      }
    } catch (error) {
      console.error("Error fetching story:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-600 dark:text-zinc-400">Loading...</p>
      </div>
    );
  }

  if (!story) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-600 dark:text-zinc-400">Story not found</p>
      </div>
    );
  }

  // Transform pages to FlipBook format
  const flipBookPages: StoryPage[] = story.pages.map((page) => ({
    page: page.page || 0,
    title: page.title,
    text: page.text,
    imageUrl: page.imageUrl,
  }));

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href={`/dashboard/guardian/child/${childId}`}
          className="mb-4 inline-block text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          ← Back to {childName || "Child"}'s Dashboard
        </Link>

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-black dark:text-zinc-50">
            Story
          </h1>
          <div className="mt-2 flex flex-wrap gap-2">
            {story.moralTags.map((tag) => (
              <span
                key={tag}
                className="rounded bg-zinc-100 px-2 py-1 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
              >
                {tag}
              </span>
            ))}
            <span className="rounded bg-zinc-100 px-2 py-1 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              {story.tone}
            </span>
          </div>
        </div>

        {story.pages.length === 0 ? (
          <div className="rounded-lg bg-white p-6 shadow-md dark:bg-zinc-900">
            <p className="text-zinc-600 dark:text-zinc-400">
              Story content is being generated...
            </p>
          </div>
        ) : (
          <div className="flex justify-center">
            <FlipBook pages={flipBookPages} />
          </div>
        )}
      </div>
    </div>
  );
}


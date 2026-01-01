"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Navbar from "@/components/navbar";
import FlipBook, { StoryPage } from "@/components/FlipBook";

interface StoryPageResponse {
  page: number;
  story_text: string;
  image_url?: string;
  image_prompt?: string;
}

export default function StoryResultPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [storyData, setStoryData] = useState<any>(null);
  const [pages, setPages] = useState<StoryPageResponse[]>([]);
  const [classroomId, setClassroomId] = useState<string | null>(null);

  useEffect(() => {
    const generateStory = async () => {
      try {
        const drawingId = searchParams.get("drawingId");
        const referenceImageUrl = searchParams.get("referenceImageUrl");
        const topic = searchParams.get("topic");
        const grade = searchParams.get("grade");
        const numPages = searchParams.get("numPages");
        const moralTagsParam = searchParams.get("moralTags");

        if (!drawingId || !referenceImageUrl || !topic || !grade || !numPages) {
          setError("Missing required parameters");
          setLoading(false);
          return;
        }

        // Parse moral tags
        let moralTags: string[] = [];
        if (moralTagsParam) {
          try {
            moralTags = JSON.parse(moralTagsParam);
          } catch {
            // If not JSON, treat as comma-separated
            moralTags = moralTagsParam.split(",").map((tag) => tag.trim());
          }
        }

        const response = await fetch("/api/stories/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            drawingId,
            referenceImageUrl,
            topic,
            grade: parseInt(grade),
            numPages: parseInt(numPages),
            moralTags: moralTags.length > 0 ? moralTags : undefined,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to generate story");
        }

        const data = await response.json();
        setStoryData(data.story);
        setPages(data.pages || []);
        setClassroomId(data.classroomId || null);
      } catch (err: any) {
        console.error("Story generation error:", err);
        setError(err.message || "An error occurred");
      } finally {
        setLoading(false);
      }
    };

    generateStory();
  }, [searchParams]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mb-4 animate-spin rounded-full h-12 w-12 border-b-2 border-zinc-900 dark:border-zinc-50 mx-auto"></div>
          <p className="text-zinc-600 dark:text-zinc-400">Generating your story...</p>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-500">This may take a few moments</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button
            onClick={() => router.back()}
            className="rounded-md bg-black px-4 py-2 text-white dark:bg-zinc-50 dark:text-black"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  // Transform pages from API format to FlipBook format
  const flipBookPages: StoryPage[] = pages.map((page) => ({
    page: page.page,
    text: page.story_text,
    imageUrl: page.image_url,
  }));

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-900">
      <Navbar />
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-black dark:text-zinc-50">Story Result</h1>
          <button
            onClick={() => router.back()}
            className="rounded-md border border-zinc-300 px-4 py-2 dark:border-zinc-700"
          >
            Back
          </button>
        </div>

        {/* FlipBook Display */}
        {pages.length > 0 && (
          <div className="mb-8 flex justify-center">
            <FlipBook pages={flipBookPages} />
          </div>
        )}

        {/* JSON Display - keeping for debugging but can be removed later */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4 text-black dark:text-zinc-50">Story JSON</h2>
          <div className="rounded-lg border border-zinc-300 dark:border-zinc-700 p-4 bg-zinc-50 dark:bg-zinc-800 overflow-auto">
            <pre className="text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
              {JSON.stringify(storyData, null, 2)}
            </pre>
          </div>
        </div>

        {/* Classroom ID Display */}
        {classroomId && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4 text-black dark:text-zinc-50">Classroom ID</h2>
            <div className="rounded-lg border border-zinc-300 dark:border-zinc-700 p-4 bg-zinc-50 dark:bg-zinc-800">
              <p className="text-sm text-zinc-800 dark:text-zinc-200 font-mono">{classroomId}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


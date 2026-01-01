"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TrashIcon } from "@heroicons/react/24/solid";
import DrawingUpload from "./DrawingUpload";

interface Story {
  id: string;
  moralTags: string[];
  tone: string;
  pages: any[];
  drawingUrl?: string;
  createdAt: string;
}

interface Child {
  id: string;
  firstName: string;
  grade: string;
  createdAt: string;
  recentStories: Story[];
}

interface ChildCardProps {
  child: Child;
  onStartStory: (child: Child, drawingUrl: string, drawingId: string) => void;
  onDeleteChild: (childId: string) => void;
  onDeleteStory: (storyId: string) => void;
}

export default function ChildCard({
  child,
  onStartStory,
  onDeleteChild,
  onDeleteStory,
}: ChildCardProps) {
  const router = useRouter();
  const [showUpload, setShowUpload] = useState(false);
  const recentStories = child.recentStories.slice(0, 3);

  return (
    <div className="rounded-lg bg-[var(--light-blue)] p-6 shadow-xl w-80">
      <div className="mb-4 flex items-start justify-between">
        <div
          className="flex-1 cursor-pointer"
          onClick={() => router.push(`/dashboard/guardian/child/${child.id}`)}
        >
          <h2 className="text-xl font-semibold text-black hover:underline">
            {child.firstName}
          </h2>
          <p className="text-sm text-zinc-600">{child.grade}</p>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onDeleteChild(child.id);
          }}
          className="rounded-md bg-red-600 px-3 py-1 text-sm font-medium text-white hover:bg-red-700 transition"
          title="Delete child"
        >
          <TrashIcon className="h-5 w-5" />
        </button>
      </div>

      <div className="mb-4">
        <h3 className="mb-2 text-sm font-medium text-[#fff5e2]">Recent Stories</h3>
        {recentStories.length === 0 ? (
          <p className="text-sm text-[#d1e1eb]">No stories yet</p>
        ) : (
          <div className="space-y-2">
            {recentStories.map((story) => (
              <div
                key={story.id}
                className="flex items-center justify-between rounded border border-zinc-200 p-2 text-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="text-zinc-700">{story.moralTags.join(", ")} • {story.tone}</span>
                  <span className="text-xs text-zinc-500">({story.pages.length} pages)</span>
                </div>

                <button
                  onClick={() => onDeleteStory(story.id)}
                  className="rounded-full p-1 text-[#fff5e2] hover:bg-red-700 transition"
                  title="Delete story"
                >
                  <TrashIcon className="h-6 w-6" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {showUpload && (
        <DrawingUpload
          childId={child.id}
          onClose={() => setShowUpload(false)}
          onUploadComplete={(drawingUrl, drawingId) => {
            setShowUpload(false);
            onStartStory(child, drawingUrl, drawingId);
          }}
        />
      )}
    </div>
  );
}
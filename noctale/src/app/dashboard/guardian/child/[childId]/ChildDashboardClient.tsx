"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DrawingUpload from "@/app/dashboard/guardian/DrawingUpload";
import CreateStoryModal from "@/app/dashboard/guardian/CreateStoryModal";

interface Story {
  id: string;
  moralTags: string[];
  tone: string;
  pages: any[];
  drawingUrl?: string;
  drawingId: string;
  createdAt: string;
}

interface Child {
  id: string;
  firstName: string;
  grade: string;
  createdAt: string;
}

interface Classroom {
  id: string;
  name: string;
  gradeBand: string;
  teacherName: string;
  teacherEmail: string;
}

interface ChildDashboardClientProps {
  childId: string;
}

export default function ChildDashboardClient({ childId }: ChildDashboardClientProps) {
  const router = useRouter();
  const [child, setChild] = useState<Child | null>(null);
  const [stories, setStories] = useState<Story[]>([]);
  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [loading, setLoading] = useState(true);

  // Story Creation Flow
  const [showUpload, setShowUpload] = useState(false);
  const [showCreateStory, setShowCreateStory] = useState(false);
  const [selectedDrawing, setSelectedDrawing] = useState<string | null>(null);
  const [selectedDrawingId, setSelectedDrawingId] = useState<string | null>(null);

  // Classroom Join Flow
  const [showJoinClassroom, setShowJoinClassroom] = useState(false);
  const [inviteCode, setInviteCode] = useState("");

  useEffect(() => {
    fetchDashboardData();
  }, [childId]);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch(`/api/children/${childId}/dashboard`);
      if (res.ok) {
        const data = await res.json();
        setChild(data.child);
        setStories(data.stories);
        setClassroom(data.classroom);
      } else {
        console.error("Failed to fetch dashboard data:", res.status);
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinClassroom = async () => {
    if (!inviteCode.trim()) {
      alert("Please enter an invite code");
      return;
    }
    try {
      const res = await fetch("/api/classrooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childId, inviteCode: inviteCode.trim() }),
      });

      if (res.ok) {
        const data = await res.json();
        setClassroom(data.classroom);
        setShowJoinClassroom(false);
        setInviteCode("");
        fetchDashboardData();
      } else {
        const error = await res.json();
        alert(error.error || "Failed to join classroom");
      }
    } catch (error) {
      console.error("Error joining classroom:", error);
      alert("An error occurred while joining the classroom");
    }
  };

  const handleLeaveClassroom = async () => {
    if (!confirm("Are you sure you want to leave this classroom?")) return;

    try {
      const res = await fetch("/api/classrooms/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childId }),
      });

      if (res.ok) {
        setClassroom(null);
        fetchDashboardData();
      } else {
        const error = await res.json();
        alert(error.error || "Failed to leave classroom");
      }
    } catch (error) {
      console.error("Error leaving classroom:", error);
      alert("An error occurred while leaving the classroom");
    }
  };

  const handleStoryClick = (story: Story) => {
    router.push(`/dashboard/guardian/child/${childId}/story/${story.id}`);
  };

  const handleStoryCreated = () => {
    setShowCreateStory(false);
    setSelectedDrawing(null);
    setSelectedDrawingId(null);
    fetchDashboardData();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-600 dark:text-zinc-400">Loading...</p>
      </div>
    );
  }

  if (!child) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-600 dark:text-zinc-400">Child not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <Link
            href="/dashboard/guardian"
            className="mb-4 inline-block text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            ← Back to Dashboard
          </Link>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-black dark:text-zinc-50">
                {child.firstName}'s Dashboard
              </h1>
              <p className="mt-1 text-zinc-600 dark:text-zinc-400">{child.grade}</p>
            </div>
            <button
              onClick={() => setShowUpload(true)}
              className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
            >
              Upload Drawing
            </button>
          </div>
        </div>

        {/* Classroom Section */}
        <div className="mb-8 rounded-lg bg-white p-6 shadow-md dark:bg-zinc-900">
          <h2 className="mb-4 text-xl font-semibold text-black dark:text-zinc-50">
            Classroom
          </h2>
          {classroom ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-zinc-700 dark:text-zinc-300">
                  <span className="font-medium">Classroom:</span> {classroom.name}
                </p>
                <p className="text-zinc-700 dark:text-zinc-300">
                  <span className="font-medium">Teacher:</span> {classroom.teacherName}
                </p>
                <p className="text-zinc-700 dark:text-zinc-300">
                  <span className="font-medium">Grade Band:</span> {classroom.gradeBand}
                </p>
              </div>
              <button
                onClick={handleLeaveClassroom}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
              >
                Leave Classroom
              </button>
            </div>
          ) : (
            <div>
              <p className="mb-4 text-zinc-600 dark:text-zinc-400">
                Not enrolled in a classroom
              </p>
              {!showJoinClassroom ? (
                <button
                  onClick={() => setShowJoinClassroom(true)}
                  className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
                >
                  Join Classroom
                </button>
              ) : (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="Enter invite code"
                    className="w-full rounded-md border border-zinc-300 px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleJoinClassroom}
                      className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
                    >
                      Join
                    </button>
                    <button
                      onClick={() => {
                        setShowJoinClassroom(false);
                        setInviteCode("");
                      }}
                      className="rounded-md border border-zinc-300 px-4 py-2 text-sm transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Stories Section */}
        <div className="rounded-lg bg-white p-6 shadow-md dark:bg-zinc-900">
          <h2 className="mb-4 text-xl font-semibold text-black dark:text-zinc-50">
            Stories
          </h2>
          {stories.length === 0 ? (
            <p className="text-zinc-600 dark:text-zinc-400">No stories yet</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {stories.map((story) => (
                <div
                  key={story.id}
                  className="cursor-pointer rounded-lg border border-zinc-200 p-4 transition-shadow hover:shadow-lg dark:border-zinc-700"
                  onClick={() => handleStoryClick(story)}
                >
                  {story.drawingUrl && (
                    <img
                      src={story.drawingUrl}
                      alt="Story drawing"
                      className="mb-3 h-48 w-full rounded object-cover"
                    />
                  )}
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      {story.moralTags.join(", ")}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {story.tone} • {story.pages.length} pages
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upload + Create Story Modals */}
        {showUpload && (
          <DrawingUpload
            childId={childId}
            onClose={() => setShowUpload(false)}
            onUploadComplete={(drawingUrl, drawingId) => {
              setShowUpload(false);
              setSelectedDrawing(drawingUrl);
              setSelectedDrawingId(drawingId);
              setShowCreateStory(true);
            }}
          />
        )}

        {showCreateStory && selectedDrawing && child && (
          <CreateStoryModal
            child={child}
            drawingUrl={selectedDrawing}
            drawingId={selectedDrawingId || undefined}
            onClose={() => {
              setShowCreateStory(false);
              setSelectedDrawing(null);
              setSelectedDrawingId(null);
            }}
            onSuccess={handleStoryCreated}
          />
        )}
      </div>
    </div>
  );
}

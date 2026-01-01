"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AddChildModal from "./AddChildModal";
import ChildCard from "./ChildCard";
import CreateStoryModal from "./CreateStoryModal";
import Navbar from "@/components/navbar";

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

export default function GuardianDashboardClient() {
  const router = useRouter();
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddChild, setShowAddChild] = useState(false);
  const [selectedChild, setSelectedChild] = useState<Child | null>(null);
  const [showCreateStory, setShowCreateStory] = useState(false);
  const [selectedDrawing, setSelectedDrawing] = useState<string | null>(null);
  const [selectedDrawingId, setSelectedDrawingId] = useState<string | null>(
    null
  );

  useEffect(() => {
    fetchChildren();
  }, []);

  const fetchChildren = async () => {
    try {
      const res = await fetch("/api/children");
      if (res.ok) {
        const data = await res.json();
        setChildren(data);
      }
    } catch (error) {
      console.error("Error fetching children:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleChildAdded = () => {
    fetchChildren();
    setShowAddChild(false);
  };

  const handleStoryCreated = () => {
    fetchChildren();
    setShowCreateStory(false);
    setSelectedChild(null);
    setSelectedDrawing(null);
    setSelectedDrawingId(null);
  };

  const handleDeleteChild = async (childId: string) => {
    if (!confirm(`Are you sure you want to delete this child and all their stories and drawings? This action cannot be undone.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/children/${childId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        fetchChildren();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to delete child");
      }
    } catch (error) {
      console.error("Error deleting child:", error);
      alert("An error occurred while deleting the child");
    }
  };

  const handleDeleteStory = async (storyId: string) => {
    if (!confirm("Are you sure you want to delete this story? This action cannot be undone.")) {
      return;
    }

    try {
      const res = await fetch(`/api/stories/${storyId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        fetchChildren();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to delete story");
      }
    } catch (error) {
      console.error("Error deleting story:", error);
      alert("An error occurred while deleting the story");
    }
  };

  const handleStartStory = (
    child: Child,
    drawingUrl: string,
    drawingId: string
  ) => {
    setSelectedChild(child);
    setSelectedDrawing(drawingUrl);
    setSelectedDrawingId(drawingId);
    setShowCreateStory(true);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/signin");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-600">Loading...</p>
      </div>
    );
  }

  return (
    <div
      className="flex min-h-screen font-sans bg-center bg-no-repeat bg-cover"
      style={{
        backgroundImage: "url('/BACKGROUND.png')",
        padding: "3rem",
      }}
    >
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-black">Guardian Dashboard</h1>
          <div className="flex gap-2">
            <button
              onClick={() => setShowAddChild(true)}
              className="rounded-md bg-black px-4 py-2 font-medium text-white transition hover:bg-zinc-800"
            >
              Add Child
            </button>
            <button
              onClick={handleLogout}
              className="rounded-md border border-zinc-300 px-4 py-2 font-medium transition hover:bg-zinc-50"
            >
              Logout
            </button>
          </div>
        </div>

        {children.length === 0 ? (
          <div className="rounded-lg bg-white p-8 text-center shadow-md">
            <p className="mb-4 text-zinc-600">No children added yet.</p>
            <button
              onClick={() => setShowAddChild(true)}
              className="rounded-md bg-black px-4 py-2 font-medium text-white hover:bg-zinc-800"
            >
              Add Your First Child
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {children.map((child) => (
              <ChildCard
                key={child.id}
                child={child}
                onStartStory={handleStartStory}
                onDeleteChild={handleDeleteChild}
                onDeleteStory={handleDeleteStory}
              />
            ))}
          </div>
        )}

        {showAddChild && (
          <AddChildModal
            onClose={() => setShowAddChild(false)}
            onSuccess={handleChildAdded}
          />
        )}

        {showCreateStory && selectedChild && selectedDrawing && (
          <CreateStoryModal
            child={selectedChild}
            drawingUrl={selectedDrawing}
            drawingId={selectedDrawingId || undefined}
            onClose={() => {
              setShowCreateStory(false);
              setSelectedChild(null);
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

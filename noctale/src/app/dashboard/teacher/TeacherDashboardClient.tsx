"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/navbar";
import CreateClassroomModal from "./CreateClassroomModal";

interface Report {
  id: string;
  reportUrl: string;
  moralTags: string[];
  tone: string;
  createdAt: string;
}

interface Student {
  id: string;
  firstName: string;
  grade: string;
  reports: Report[];
}

interface Classroom {
  id: string;
  name: string;
  gradeBand: string;
  inviteCode: string;
  students: Student[];
}

export default function TeacherDashboardClient() {
  const router = useRouter();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateClassroom, setShowCreateClassroom] = useState(false);

  useEffect(() => {
    fetchClassrooms();
  }, []);

  const fetchClassrooms = async () => {
    try {
      const res = await fetch("/api/teacher/classrooms");
      if (res.ok) {
        const data = await res.json();
        setClassrooms(data);
      } else {
        console.error("Failed to fetch classrooms:", res.status);
      }
    } catch (error) {
      console.error("Error fetching classrooms:", error);
    } finally {
      setLoading(false);
    }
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
        <p className="text-zinc-600 dark:text-zinc-400">Loading...</p>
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
          <h1 className="text-3xl font-bold text-black dark:text-zinc-50">
            Teacher Dashboard
          </h1>
          <div className="flex gap-2">
            <button
              onClick={() => setShowCreateClassroom(true)}
              className="rounded-md bg-black px-4 py-2 font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
            >
              Create Classroom
            </button>
            <button
              onClick={handleLogout}
              className="rounded-md border border-zinc-300 px-4 py-2 font-medium transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              Logout
            </button>
          </div>
        </div>

        {classrooms.length === 0 ? (
          <div className="rounded-lg bg-white p-8 text-center shadow-md dark:bg-zinc-900">
            <p className="mb-4 text-zinc-600 dark:text-zinc-400">
              No classrooms found. Create a classroom to get started.
            </p>
            <button
              onClick={() => setShowCreateClassroom(true)}
              className="rounded-md bg-black px-4 py-2 font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
            >
              Create Your First Classroom
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {classrooms.map((classroom) => (
              <div
                key={classroom.id}
                className="cursor-pointer rounded-lg bg-white p-6 shadow-md transition-shadow hover:shadow-lg dark:bg-zinc-900"
                onClick={() => router.push(`/dashboard/teacher/classroom/${classroom.id}`)}
              >
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <h2 className="text-2xl font-semibold text-black dark:text-zinc-50">
                      {classroom.name}
                    </h2>
                    <p className="text-zinc-600 dark:text-zinc-400">
                      {classroom.gradeBand}
                    </p>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                      Invite Code: <span className="font-mono">{classroom.inviteCode}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <h3 className="mb-4 text-lg font-medium text-black dark:text-zinc-50">
                    Students ({classroom.students.length})
                  </h3>
                  {classroom.students.length === 0 ? (
                    <p className="text-zinc-600 dark:text-zinc-400">
                      No students enrolled yet.
                    </p>
                  ) : (
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      Click to view detailed dashboard with reports and notes
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {showCreateClassroom && (
          <CreateClassroomModal
            onClose={() => setShowCreateClassroom(false)}
            onSuccess={() => {
              setShowCreateClassroom(false);
              fetchClassrooms();
            }}
          />
        )}
      </div>
    </div>
  );
}


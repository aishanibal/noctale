"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/navbar";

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
  teacherNote: {
    id: string;
    note: string;
    updatedAt: string;
  } | null;
}

interface Classroom {
  id: string;
  name: string;
  gradeBand: string;
  inviteCode: string;
  pdfUrl: string | null;
  createdAt: string;
}

interface ClassroomDashboardClientProps {
  classroomId: string;
}

export default function ClassroomDashboardClient({
  classroomId,
}: ClassroomDashboardClientProps) {
  const router = useRouter();
  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPdfUpload, setShowPdfUpload] = useState(false);
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");
  const [uploadingPdf, setUploadingPdf] = useState(false);

  useEffect(() => {
    fetchClassroomData();
  }, [classroomId]);

  const fetchClassroomData = async () => {
    try {
      const res = await fetch(`/api/classrooms/${classroomId}`);
      if (res.ok) {
        const data = await res.json();
        setClassroom(data.classroom);
        setStudents(data.students);
      } else {
        console.error("Failed to fetch classroom data:", res.status);
      }
    } catch (error) {
      console.error("Error fetching classroom data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      alert("Please upload a PDF file");
      return;
    }

    setUploadingPdf(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`/api/classrooms/${classroomId}/pdf`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setClassroom((prev) => (prev ? { ...prev, pdfUrl: data.pdfUrl } : null));
        setShowPdfUpload(false);
        alert("PDF uploaded successfully");
      } else {
        const error = await res.json();
        alert(error.error || "Failed to upload PDF");
      }
    } catch (error) {
      console.error("Error uploading PDF:", error);
      alert("An error occurred while uploading the PDF");
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleSaveNote = async (childId: string) => {
    if (!noteText.trim()) {
      alert("Note cannot be empty");
      return;
    }

    try {
      const res = await fetch(`/api/classrooms/${classroomId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childId, note: noteText.trim() }),
      });

      if (res.ok) {
        const data = await res.json();
        setStudents((prev) =>
          prev.map((student) =>
            student.id === childId
              ? {
                  ...student,
                  teacherNote: {
                    id: data.id,
                    note: data.note,
                    updatedAt: data.updatedAt,
                  },
                }
              : student
          )
        );
        setEditingNote(null);
        setNoteText("");
        alert("Note saved successfully");
      } else {
        const error = await res.json();
        alert(error.error || "Failed to save note");
      }
    } catch (error) {
      console.error("Error saving note:", error);
      alert("An error occurred while saving the note");
    }
  };

  const handleEditNote = (student: Student) => {
    setEditingNote(student.id);
    setNoteText(student.teacherNote?.note || "");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-600 dark:text-zinc-400">Loading...</p>
      </div>
    );
  }

  if (!classroom) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-600 dark:text-zinc-400">Classroom not found</p>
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
        <div className="mb-8">
          <Link
            href="/dashboard/teacher"
            className="mb-4 inline-block text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            ← Back to Teacher Dashboard
          </Link>
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-black dark:text-zinc-50">
              {classroom.name}
            </h1>
            <p className="text-lg text-zinc-700 dark:text-zinc-300">
              {classroom.gradeBand}
            </p>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Invite Code: <span className="font-mono">{classroom.inviteCode}</span>
            </p>
          </div>

          {/* Classroom Planner/Base PDF Section */}
          <div className="mb-8 rounded-lg bg-white p-6 shadow-md dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
                  Classroom Planner Base
                </h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Upload a PDF planner that will be available for this classroom
                </p>
              </div>
              <label
                onClick={(e) => e.stopPropagation()}
                className="cursor-pointer rounded-md bg-black px-4 py-2 font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
              >
                {uploadingPdf
                  ? "Uploading..."
                  : classroom.pdfUrl
                  ? "Update Planner"
                  : "Upload Planner"}
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handlePdfUpload}
                  disabled={uploadingPdf}
                  className="hidden"
                />
              </label>
            </div>
            {classroom.pdfUrl ? (
              <div className="rounded border border-zinc-200 p-4 dark:border-zinc-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-black dark:text-zinc-50">
                      Planner Available
                    </p>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      Click below to view or download the classroom planner
                    </p>
                  </div>
                  <a
                    href={classroom.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-700"
                  >
                    View Planner
                  </a>
                </div>
              </div>
            ) : (
              <div className="rounded border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
                <p className="text-zinc-600 dark:text-zinc-400">
                  No planner uploaded yet. Click "Upload Planner" above to add one.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {students.length === 0 ? (
            <div className="rounded-lg bg-white p-8 text-center shadow-md dark:bg-zinc-900">
              <p className="text-zinc-600 dark:text-zinc-400">
                No students enrolled yet.
              </p>
            </div>
          ) : (
            students.map((student) => (
              <div
                key={student.id}
                className="rounded-lg bg-white p-6 shadow-md dark:bg-zinc-900"
              >
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <h2 className="text-2xl font-semibold text-black dark:text-zinc-50">
                      {student.firstName}
                    </h2>
                    <p className="text-zinc-600 dark:text-zinc-400">
                      {student.grade}
                    </p>
                  </div>
                </div>

                {/* Teacher Notes Section */}
                <div className="mb-6 rounded border border-zinc-200 p-4 dark:border-zinc-700">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-lg font-medium text-black dark:text-zinc-50">
                      Teacher Notes
                    </h3>
                    {editingNote !== student.id && (
                      <button
                        onClick={() => handleEditNote(student)}
                        className="rounded-md bg-blue-600 px-3 py-1 text-sm font-medium text-white transition-colors hover:bg-blue-700"
                      >
                        {student.teacherNote ? "Edit Note" : "Add Note"}
                      </button>
                    )}
                  </div>
                  {editingNote === student.id ? (
                    <div className="space-y-2">
                      <textarea
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Enter your notes about this student..."
                        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
                        rows={4}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleSaveNote(student.id)}
                          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => {
                            setEditingNote(null);
                            setNoteText("");
                          }}
                          className="rounded-md border border-zinc-300 px-4 py-2 text-sm transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : student.teacherNote ? (
                    <div>
                      <p className="text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                        {student.teacherNote.note}
                      </p>
                      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                        Last updated:{" "}
                        {new Date(student.teacherNote.updatedAt).toLocaleString()}
                      </p>
                    </div>
                  ) : (
                    <p className="text-zinc-500 dark:text-zinc-400 italic">
                      No notes yet. Click "Add Note" to add one.
                    </p>
                  )}
                </div>

                {/* Reports Section */}
                <div>
                  <h3 className="mb-4 text-lg font-medium text-black dark:text-zinc-50">
                    Reports ({student.reports.length})
                  </h3>
                  {student.reports.length === 0 ? (
                    <p className="text-zinc-600 dark:text-zinc-400">
                      No reports available yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {student.reports.map((report) => (
                        <div
                          key={report.id}
                          className="flex items-center justify-between rounded bg-zinc-50 p-3 dark:bg-zinc-800"
                        >
                          <div className="flex-1">
                            <div className="mb-1 flex flex-wrap gap-2">
                              {report.moralTags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded bg-zinc-200 px-2 py-1 text-xs text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300"
                                >
                                  {tag}
                                </span>
                              ))}
                              <span className="rounded bg-zinc-200 px-2 py-1 text-xs text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300">
                                {report.tone}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                              {new Date(report.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <a
                            href={report.reportUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-4 rounded-md bg-blue-600 px-3 py-1 text-sm font-medium text-white transition-colors hover:bg-blue-700"
                          >
                            View Report
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}


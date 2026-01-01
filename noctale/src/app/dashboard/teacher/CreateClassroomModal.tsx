"use client";

import { useState } from "react";

interface CreateClassroomModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

const GRADE_BANDS = [
  "Pre-K",
  "K-2",
  "3-5",
  "6-8",
  "9-12",
];

export default function CreateClassroomModal({
  onClose,
  onSuccess,
}: CreateClassroomModalProps) {
  const [formData, setFormData] = useState({ name: "", gradeBand: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Classroom name is required";
    }

    if (!formData.gradeBand) {
      newErrors.gradeBand = "Grade band is required";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/classrooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name.trim(),
          gradeBand: formData.gradeBand,
        }),
      });

      if (res.ok) {
        onSuccess();
      } else {
        const data = await res.json();
        setErrors({ submit: data.error || "Failed to create classroom" });
      }
    } catch (error) {
      setErrors({ submit: "An error occurred. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-zinc-900">
        <h2 className="mb-4 text-xl font-bold text-black dark:text-zinc-50">
          Create Classroom
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Classroom Name
            </label>
            <input
              id="name"
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
              placeholder="e.g., Mrs. Smith's Class"
              required
            />
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="gradeBand"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Grade Band
            </label>
            <select
              id="gradeBand"
              value={formData.gradeBand}
              onChange={(e) =>
                setFormData({ ...formData, gradeBand: e.target.value })
              }
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
              required
            >
              <option value="">Select a grade band</option>
              {GRADE_BANDS.map((band) => (
                <option key={band} value={band}>
                  {band}
                </option>
              ))}
            </select>
            {errors.gradeBand && (
              <p className="mt-1 text-sm text-red-600">{errors.gradeBand}</p>
            )}
          </div>

          {errors.submit && (
            <p className="text-sm text-red-600">{errors.submit}</p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-md border border-zinc-300 px-4 py-2 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 rounded-md bg-black px-4 py-2 font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
            >
              {isLoading ? "Creating..." : "Create Classroom"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


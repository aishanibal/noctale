"use client";

import { useState, useEffect } from "react";

interface CreateStoryModalProps {
  child: { id: string; firstName: string };
  drawingUrl: string;
  drawingId?: string;
  onClose: () => void;
  onSuccess: () => void;
}

const MORAL_TAGS = [
  "Kindness",
  "Honesty",
  "Courage",
  "Friendship",
  "Perseverance",
  "Respect",
  "Empathy",
  "Responsibility",
];

const GRADES = [1, 2, 3, 4, 5];
const PAGE_OPTIONS = [3, 4, 5, 6, 7, 8];

export default function CreateStoryModal({
  child,
  drawingUrl,
  drawingId: propDrawingId,
  onClose,
  onSuccess,
}: CreateStoryModalProps) {
  const [formData, setFormData] = useState({
    moralTags: [] as string[],
    grade: 1,
    numPages: 5,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [drawingId, setDrawingId] = useState<string | null>(
    propDrawingId || null
  );

  // If drawingId not provided, fetch the most recent drawing for this child
  useEffect(() => {
    if (!drawingId) {
      fetch(`/api/drawings/child/${child.id}`)
        .then((res) => res.json())
        .then((drawings) => {
          if (drawings.length > 0) {
            // Find drawing matching the URL
            const matchingDrawing = drawings.find(
              (d: any) => d.fileUrl === drawingUrl
            );
            if (matchingDrawing) {
              setDrawingId(matchingDrawing.id);
            } else if (drawings.length > 0) {
              // Fallback to most recent
              setDrawingId(drawings[0].id);
            }
          }
        })
        .catch(console.error);
    }
  }, [drawingId, child.id, drawingUrl]);

  const toggleMoralTag = (tag: string) => {
    setFormData((prev) => ({
      ...prev,
      moralTags: prev.moralTags.includes(tag)
        ? prev.moralTags.filter((t) => t !== tag)
        : [...prev.moralTags, tag],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (formData.moralTags.length === 0) {
      newErrors.moralTags = "Please select at least one moral tag";
    }

    if (!drawingId) {
      newErrors.submit = "Drawing not found. Please try uploading again.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    try {
      // Get the reference image URL from the drawing
      const drawingRes = await fetch(`/api/drawings/child/${child.id}`);
      const drawings = await drawingRes.json();
      const drawing = drawings.find((d: any) => d.id === drawingId);
      
      if (!drawing) {
        throw new Error("Drawing not found");
      }

      // Redirect to story generation page with parameters
      const params = new URLSearchParams({
        drawingId: drawingId!,
        referenceImageUrl: drawing.referenceImageUrl || drawing.fileUrl,
        topic: formData.moralTags[0].toLowerCase(), // Use first moral tag as topic
        grade: formData.grade.toString(),
        numPages: formData.numPages.toString(),
        moralTags: JSON.stringify(formData.moralTags), // Send as JSON string
      });

      // Redirect to story results page
      window.location.href = `/dashboard/guardian/story-result?${params.toString()}`;
    } catch (error: any) {
      setErrors({ submit: error.message || "An error occurred" });
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="w-full max-w-2xl rounded-lg bg-white p-6 shadow-xl dark:bg-zinc-900">
        <h2 className="mb-4 text-xl font-bold text-black dark:text-zinc-50">
          Create Story for {child.firstName}
        </h2>

        <div className="mb-4 rounded border border-zinc-300 p-2 dark:border-zinc-700">
          <img
            src={drawingUrl}
            alt="Drawing"
            className="h-48 w-full object-contain"
          />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Moral Tags / Lessons
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {MORAL_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleMoralTag(tag)}
                  className={`rounded-md px-3 py-1 text-sm transition-colors ${
                    formData.moralTags.includes(tag)
                      ? "bg-black text-white dark:bg-zinc-50 dark:text-black"
                      : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
            {errors.moralTags && (
              <p className="mt-1 text-sm text-red-600">{errors.moralTags}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="grade"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Grade Level
            </label>
            <select
              id="grade"
              value={formData.grade}
              onChange={(e) =>
                setFormData({ ...formData, grade: parseInt(e.target.value) })
              }
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
              required
            >
              {GRADES.map((grade) => (
                <option key={grade} value={grade}>
                  Grade {grade}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="numPages"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Number of Pages
            </label>
            <select
              id="numPages"
              value={formData.numPages}
              onChange={(e) =>
                setFormData({ ...formData, numPages: parseInt(e.target.value) })
              }
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
              required
            >
              {PAGE_OPTIONS.map((pages) => (
                <option key={pages} value={pages}>
                  {pages} pages
                </option>
              ))}
            </select>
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
              {isLoading ? "Generating Story..." : "Generate Story"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


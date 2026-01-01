"use client";

import { useState, useRef } from "react";

interface DrawingUploadProps {
  childId: string;
  onClose: () => void;
  onUploadComplete: (drawingUrl: string, drawingId: string) => void;
}

export default function DrawingUpload({
  childId,
  onClose,
  onUploadComplete,
}: DrawingUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingReference, setIsGeneratingReference] = useState(false);
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }

    setFile(selectedFile);
    setError(null);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    setError(null);

    try {
      // Upload file through our API (avoids CORS issues)
      const formData = new FormData();
      formData.append("file", file);
      formData.append("childId", childId);

      console.log("Uploading file through API:", { childId, fileName: file.name });
      const uploadRes = await fetch("/api/drawings/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) {
        let errorMessage = "Failed to upload drawing";
        const status = uploadRes.status;
        const statusText = uploadRes.statusText;
        
        // Try to get error message from response
        try {
          const contentType = uploadRes.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            const data = await uploadRes.json();
            errorMessage = data.error || data.message || errorMessage;
            console.error("Upload error response:", {
              status,
              statusText,
              error: data.error,
              message: data.message,
              fullResponse: data,
            });
          } else {
            // Response is not JSON, try to get text
            const text = await uploadRes.text();
            errorMessage = text || `Upload failed with status ${status}: ${statusText}`;
            console.error("Upload error (non-JSON):", {
              status,
              statusText,
              body: text,
            });
          }
        } catch (parseError: any) {
          // If we can't parse the response, use status info
          errorMessage = `Upload failed with status ${status}: ${statusText || "Unknown error"}`;
          console.error("Upload error (parse failed):", {
            status,
            statusText,
            parseError: parseError.message,
          });
        }
        
        // Provide user-friendly error messages based on status codes
        if (status === 401) {
          errorMessage = "You are not authorized to upload drawings. Please log in again.";
        } else if (status === 404) {
          errorMessage = "Child not found. Please refresh the page and try again.";
        } else if (status === 500) {
          if (!errorMessage.includes("configuration") && !errorMessage.includes("GCS") && !errorMessage.includes("Database")) {
            errorMessage = "Server error. Please check your configuration and try again.";
          }
        }
        
        throw new Error(errorMessage);
      }

      const drawing = await uploadRes.json();
      console.log("Drawing uploaded successfully:", drawing);
      
      // Generate reference image and wait for it to complete
      if (drawing.id) {
        setIsGeneratingReference(true);
        try {
          const refineRes = await fetch(`/api/drawings/${drawing.id}/refine`, {
            method: "POST",
          });

          if (refineRes.ok) {
            const refineData = await refineRes.json();
            console.log("Reference image generated:", refineData);
            setReferenceImage(refineData.referenceImageUrl);
          } else {
            const errorData = await refineRes.json();
            console.warn("Failed to generate reference image:", errorData);
            // Don't fail the upload if reference image generation fails
          }
        } catch (err: any) {
          console.warn("Error generating reference image:", err);
          // Don't fail the upload if reference image generation fails
        } finally {
          setIsGeneratingReference(false);
        }
      }

      // Call onUploadComplete after reference image is generated (or if generation fails)
      onUploadComplete(drawing.fileUrl, drawing.id);
    } catch (err: any) {
      console.error("Upload failed:", err);
      setError(err.message || "Upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-zinc-900">
        <h2 className="mb-4 text-xl font-bold text-black dark:text-zinc-50">
          Upload Drawing
        </h2>

        <div className="space-y-4">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-md border border-zinc-300 px-4 py-2 text-sm transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              {file ? "Change File" : "Select Image"}
            </button>
            {file && (
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                {file.name}
              </p>
            )}
          </div>

          {preview && (
            <div className="space-y-2">
              <div className="rounded border border-zinc-300 p-2 dark:border-zinc-700">
                <p className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Original Drawing
                </p>
                <img
                  src={preview}
                  alt="Preview"
                  className="h-48 w-full object-contain"
                />
              </div>
              {isGeneratingReference && (
                <div className="rounded border border-zinc-300 p-2 dark:border-zinc-700">
                  <p className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Generating Reference Image...
                  </p>
                  <div className="flex h-48 items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900 dark:border-zinc-50"></div>
                  </div>
                </div>
              )}
              {referenceImage && (
                <div className="rounded border border-zinc-300 p-2 dark:border-zinc-700">
                  <p className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Reference Image
                  </p>
                  <img
                    src={referenceImage}
                    alt="Reference"
                    className="h-48 w-full object-contain"
                  />
                </div>
              )}
            </div>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-md border border-zinc-300 px-4 py-2 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleUpload}
              disabled={!file || isUploading || isGeneratingReference}
              className="flex-1 rounded-md bg-black px-4 py-2 font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
            >
              {isGeneratingReference
                ? "Generating Reference Image..."
                : isUploading
                ? "Uploading..."
                : "Upload"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


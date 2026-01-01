"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

export default function SignUpPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    displayName: "",
    email: "",
    password: "",
    role: "teacher" as "teacher" | "guardian",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.displayName.trim()) {
      newErrors.displayName = "Display name is required";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email) {
      newErrors.email = "Email is required";
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = "Invalid email format";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (res.ok) {
        router.push("/dashboard");
      } else {
        setErrors({ submit: data.error || "Sign up failed" });
      }
    } catch (error) {
      setErrors({ submit: "An error occurred. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="flex min-h-screen items-center justify-center font-sans bg-center bg-no-repeat bg-cover p-8 sm:p-16"
      style={{ backgroundImage: "url('/BACKGROUND.png')" }}
    >
      {/* Foreground card */}
      <div className="flex flex-col items-center text-center p-10 sm:p-12 rounded-3xl shadow-2xl max-w-md w-full bg-[var(--foreground)] bg-opacity-95 backdrop-blur-sm">
        <Image
                  src="/owl.png"
                  alt="Owl logo"
                  width={100}
                  height={10}
                  priority
                  className="-mt-10"
        />
        <h1
          className="text-5xl sm:text-6xl font-bold mb-5"
          style={{ color: "var(--background)" }}
        >
          Sign Up
        </h1>

        <form onSubmit={handleSubmit} className="w-full mt-4 space-y-5">
          {/* Display Name */}
          <div className="flex flex-col">
            <label className="mt-1 text-center text-l text-[var(--background)] mb-2">
              Display Name
            </label>
            <input
              type="text"
              value={formData.displayName}
              onChange={(e) =>
                setFormData({ ...formData, displayName: e.target.value })
              }
              className="rounded-lg border border-zinc-300 px-4 py-2 text-[var(--background)]  focus:outline-none focus:ring-2 focus:ring-[var(--background)] shadow"
            />
            {errors.displayName && (
              <p className="mt-1 text-sm text-red-600">{errors.displayName}</p>
            )}
          </div>

          {/* Email */}
          <div className="flex flex-col">
            <label className="mt-1 text-center text-l text-[var(--background)] mb-2">
              Email
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              className="rounded-lg border border-zinc-300 px-4 py-2 text-[var(--background)]  focus:outline-none focus:ring-2 focus:ring-[var(--background)] shadow"
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div className="flex flex-col">
            <label className="mt-1 text-center text-l text-[var(--background)] mb-2">
              Password
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              className="rounded-lg border border-zinc-300 px-4 py-2 text-[var(--background)]  focus:outline-none focus:ring-2 focus:ring-[var(--background)] shadow"
            />
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password}</p>
            )}
          </div>

          {/* Role */}
          <div className="flex flex-col">
            <label className="mt-1 text-center text-l text-[var(--background)] mb-2">
              Role
            </label>
            <select
              value={formData.role}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  role: e.target.value as "teacher" | "guardian",
                })
              }
              className="mb-10 rounded-lg border border-zinc-300 px-4 py-2 text-[var(--background)]  focus:outline-none focus:ring-2 focus:ring-[var(--background)] shadow"
            >
              <option value="teacher">Teacher</option>
              <option value="guardian">Guardian</option>
            </select>
          </div>

          {errors.submit && (
            <p className="text-sm text-red-600">{errors.submit}</p>
          )}

          {/* Submit Button */}
          <button
  type="submit"
  disabled={isLoading}
  className="w-full rounded-lg bg-[var(--background)] text-[var(--foreground)] py-2 font-semibold transition-colors disabled:opacity-50 shadow-lg"
  style={{ transition: "background 0.3s ease" }}
  onMouseEnter={(e) => (e.currentTarget.style.background = "#a991c5")}
  onMouseLeave={(e) => (e.currentTarget.style.background = "var(--background)")}
>
            {isLoading ? "Signing up..." : "Sign Up"}
          </button>
        </form>

        {/* Already have account */}
        <p className="mt-4 text-center text-sm font-medium text-[var(--background)]">
          Already have an account?{" "}
          <Link
            href="/signin"
            className="font-medium text-[var(--background)] hover:underline"
          >
            Login here
          </Link> 
        </p>
      </div>
    </div>
  );
}
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

export default function SignInPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email) {
      newErrors.email = "Email is required";
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = "Invalid email format";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (res.ok) {
        router.push("/dashboard");
      } else {
        setErrors({ submit: data.error || "Sign in failed" });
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
          Login
        </h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col">
            <label
              htmlFor="email"
              className="mt-1 text-center text-l text-[var(--background)] mb-2">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              className="rounded-lg border border-zinc-300 px-4 py-2 text-[var(--background)]  focus:outline-none focus:ring-2 focus:ring-[var(--background)] shadow"
              required
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email}</p>
            )}
          </div>

          <div className="flex flex-col">
            <label
              htmlFor="password"
              className="mt-1 text-center text-l text-[var(--background)] mb-2"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              className="mb-10 rounded-lg border border-zinc-300 px-4 py-2 text-[var(--background)]  focus:outline-none focus:ring-2 focus:ring-[var(--background)] shadow"
              required
            />
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password}</p>
            )}
          </div>

          {errors.submit && (
            <p className="text-sm text-red-600">{errors.submit}</p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-lg bg-[var(--background)] text-[var(--foreground)] py-2 font-semibold transition-colors disabled:opacity-50 shadow-lg"
            style={{ transition: "background 0.3s ease" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#a991c5")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "var(--background)")}
          >
            {isLoading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm font-medium text-[var(--background)]">
          Don't have an account?{" "}
          <a
            href="/signup"
            className="font-medium text-[var(--background)] hover:underline"
          >
            Sign up
          </a>
        </p>
      </div>
    </div>
  );
}


"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";

export default function HomePage() {
  return (
    <div
      className="flex min-h-screen items-center justify-center font-sans bg-center bg-no-repeat bg-cover"
      style={{backgroundImage:"url('/BACKGROUND.png')",
        padding: "3rem",
      }}
    >
      {/* Foreground box */}
      <div
        className="flex flex-col items-center text-center p-12 rounded-2xl shadow-2xl max-w-lg w-full"
        style={{ background: "var(--foreground)" }}
      >
        <h1
          className="text-6xl font-bold mb-2"
          style={{ color: "var(--background)" }}
        >
          Welcome to
        </h1>
        
        <Image
          src="/logo.png"
          alt="Noctale logo"
          width={600}
          height={10}
          priority
          className = "mt-10"
        />
        <h2
            className="mt-6 text-center text-lg sm:text-xl tracking-wide text-[var(--background)] mb-10"
            >
              Where Little Hands Make Big Stories.
            </h2>
        
        <div className="flex flex-col sm:flex-row gap-4 mt-8 w-full justify-center">
          <Link
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 transition-colors md:w-[158px] shadow-2xl"
            href="/signup"
            style={{
              background: "var(--background)",
              color: "var(--foreground)",
              transition: "background 0.3s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#a991c5")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "var(--background)")}
          >
            Sign-Up
          </Link>{" "}

          <Link
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 transition-colors md:w-[158px] shadow-2xl"
            href="/signin"
            style={{
              background: "var(--background)",
              color: "var(--foreground)",
              transition: "background 0.3s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#a991c5")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "var(--background)")}
          >
            Login
          </Link>{" "}
        </div>
      </div>
    </div>
  );
}

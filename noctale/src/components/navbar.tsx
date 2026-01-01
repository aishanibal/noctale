"use client";
import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";


export default function Navbar() {
    const router = useRouter();

    const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const navLinks = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/reports", label: "Reports" },
  ];

  return (
    <nav className="flex items-center justify-between px-8 py-4 bg-transparent fixed top-0 left-0 w-full z-50">
      <Link href="/dashboard">
        <Image
          src="/logo.png"
          alt="Noctale logo"
          width={100}
          height={0}
          priority
          className="bg-[var(--foreground)] rounded-full -mt-1 px-4 py-4"
        />
      </Link>

      <div className="flex gap-4">
        {navLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-full bg-[var(--light-blue)] text-[var(--cream)] px-6 py-3 font-medium shadow-md transition-all hover:bg-[#91b2c7] hover:text-white hover:shadow-lg active:scale-95"
          >
            {link.label}
          </Link>
        ))}

        <button
          onClick={handleLogout}
          className="rounded-full bg-[var(--light-blue)] text-[var(--cream)] px-6 py-3 font-medium shadow-md transition-all hover:bg-[#91b2c7] hover:text-white active:scale-95"
        >
          Logout
        </button>
      </div>
    </nav>
  );
}
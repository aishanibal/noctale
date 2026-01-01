import { redirect } from "next/navigation";
import { getCurrentUser, clearAuthCookie } from "@/lib/auth";
import Navbar from "@/components/navbar";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/signin");
  }
  // Redirect guardians to their dashboard
  if (user.role === "guardian") {
    redirect("/dashboard/guardian");
  }
  // Redirect teachers to their dashboard
  if (user.role === "teacher") {
    redirect("/dashboard/teacher");
  }

  async function handleLogout() {
    "use server";
    await clearAuthCookie();
    redirect("/signin");
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center font-sans bg-center bg-no-repeat bg-cover"
      style={{backgroundImage:"url('/BACKGROUND.png')",
        padding: "3rem",
      }}
    >
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-md dark:bg-zinc-900">
        <h1 className="mb-4 text-2xl font-bold text-black dark:text-zinc-50">
          Dashboard
        </h1>
        <p className="text-lg text-zinc-700 dark:text-zinc-300">
          Hello, {user.displayName} ({user.role})
        </p>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Teacher dashboard coming soon...
        </p>
        <form action={handleLogout} className="mt-6">
          <button
            type="submit"
            className="w-full rounded-md bg-red-600 px-4 py-2 font-medium text-white transition-colors hover:bg-red-700"
          >
            Logout
          </button>
        </form>
      </div>
    </div>
  );
}
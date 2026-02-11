import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-gray-200 dark:border-gray-800">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/dashboard" className="font-semibold">
            Work Logging
          </Link>
          <nav className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="text-sm text-gray-600 hover:text-foreground dark:text-gray-400"
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard/stations"
              className="text-sm text-gray-600 hover:text-foreground dark:text-gray-400"
            >
              Stations
            </Link>
            <Link
              href="/dashboard/people"
              className="text-sm text-gray-600 hover:text-foreground dark:text-gray-400"
            >
              People
            </Link>
            <Link
              href="/dashboard/assignment"
              className="text-sm text-gray-600 hover:text-foreground dark:text-gray-400"
            >
              Assignment
            </Link>
            <Link
              href="/dashboard/task-groups"
              className="text-sm text-gray-600 hover:text-foreground dark:text-gray-400"
            >
              Task groups
            </Link>
            <Link
              href="/dashboard/tasks"
              className="text-sm text-gray-600 hover:text-foreground dark:text-gray-400"
            >
              Tasks
            </Link>
            <Link
              href="/dashboard/counts"
              className="text-sm text-gray-600 hover:text-foreground dark:text-gray-400"
            >
              Daily counts
            </Link>
            <Link
              href="/dashboard/entries"
              className="text-sm text-gray-600 hover:text-foreground dark:text-gray-400"
            >
              Entries
            </Link>
            <Link
              href="/dashboard/reports"
              className="text-sm text-gray-600 hover:text-foreground dark:text-gray-400"
            >
              Reports
            </Link>
            <Link
              href="/dashboard/settings"
              className="text-sm text-gray-600 hover:text-foreground dark:text-gray-400"
            >
              Settings
            </Link>
            <span className="text-sm text-gray-500">{user.email}</span>
            <form action="/auth/signout" method="POST">
              <button
                type="submit"
                className="text-sm text-gray-600 hover:text-foreground dark:text-gray-400"
              >
                Sign out
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}

import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import { logoutAction } from "@/lib/actions/auth";
import type { SessionUser } from "@/lib/auth";

export default function AppHeader({ user }: { user: SessionUser }) {
  return (
    <header className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link href="/lists" className="text-lg font-bold text-gray-900 dark:text-gray-100">
          ✅ To-Do
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <span
            className="max-w-[140px] truncate text-sm text-gray-600 dark:text-gray-400 sm:max-w-[220px]"
            data-testid="current-user"
          >
            {user.username}
          </span>
          <ThemeToggle />
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Log out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}

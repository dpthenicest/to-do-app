import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import ConfirmForm from "@/components/ConfirmForm";
import CreateListForm from "@/components/CreateListForm";
import { requireUser } from "@/lib/auth";
import { deleteListAction } from "@/lib/actions/lists";
import { query } from "@/lib/db";

export const metadata = { title: "My lists – To-Do App" };

interface ListRow {
  id: number;
  name: string;
  open_count: string;
  total_count: string;
  overdue_count: string;
}

export default async function ListsPage() {
  const user = await requireUser();

  const result = await query<ListRow>(
    `SELECT l.id,
            l.name,
            COUNT(i.id) FILTER (WHERE i.done = FALSE) AS open_count,
            COUNT(i.id) AS total_count,
            COUNT(i.id) FILTER (WHERE i.done = FALSE AND i.due_date < CURRENT_DATE) AS overdue_count
     FROM lists l
     LEFT JOIN items i ON i.list_id = l.id
     WHERE l.user_id = $1
     GROUP BY l.id, l.name, l.created_at
     ORDER BY l.created_at DESC`,
    [user.id],
  );

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <h1 className="mb-4 text-2xl font-semibold text-gray-900 dark:text-gray-100">
          My lists
        </h1>

        <section className="mb-8 rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900">
          <CreateListForm />
        </section>

        {result.rows.length === 0 ? (
          <p className="text-gray-600 dark:text-gray-400">
            You have no lists yet. Create your first one above.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {result.rows.map((list) => {
              const openCount = Number(list.open_count);
              const totalCount = Number(list.total_count);
              const overdueCount = Number(list.overdue_count);

              return (
                <li
                  key={list.id}
                  className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/lists/${list.id}`}
                      className="min-w-0 flex-1"
                    >
                      <span className="block truncate font-medium text-blue-700 hover:underline dark:text-blue-400">
                        {list.name}
                      </span>
                      <span className="block text-sm text-gray-600 dark:text-gray-400">
                        {totalCount === 0
                          ? "No items yet"
                          : openCount === 0
                            ? "All done 🎉"
                            : `${openCount} open item${openCount === 1 ? "" : "s"}`}
                        {totalCount > 0 ? ` · ${totalCount} total` : null}
                      </span>
                      {overdueCount > 0 ? (
                        <span className="mt-1 inline-block rounded bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/40 dark:text-red-300">
                          {overdueCount} overdue
                        </span>
                      ) : null}
                    </Link>
                    <ConfirmForm
                      action={deleteListAction}
                      title="Delete list?"
                      message={`Delete "${list.name}" and all of its items? This cannot be undone.`}
                      confirmLabel="Delete list"
                      className="shrink-0"
                      fields={<input type="hidden" name="listId" value={list.id} />}
                      triggerAriaLabel={`Delete list ${list.name}`}
                      triggerClassName="rounded-md border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-900/30"
                    >
                      Delete
                    </ConfirmForm>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}

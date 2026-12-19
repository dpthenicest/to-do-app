import Link from "next/link";
import { notFound } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import ConfirmForm from "@/components/ConfirmForm";
import ListItems from "@/components/ListItems";
import RenameListForm from "@/components/RenameListForm";
import { requireUser } from "@/lib/auth";
import { addItemAction, deleteListAction } from "@/lib/actions/lists";
import { getLocalIsoDate } from "@/lib/dates";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  return { title: `List – To-Do App (${id})` };
}

interface ItemDbRow {
  id: number;
  text: string;
  done: boolean;
  due_date: string | null;
  position: number;
}

export default async function ListDetailPage({ params }: PageProps) {
  const user = await requireUser();
  const { id } = await params;
  const listId = Number(id);
  if (!Number.isInteger(listId) || listId <= 0) notFound();

  // Ownership is part of the query: another user's list id simply 404s.
  const listResult = await query<{ id: number; name: string }>(
    "SELECT id, name FROM lists WHERE id = $1 AND user_id = $2",
    [listId, user.id],
  );
  const list = listResult.rows[0];
  if (!list) notFound();

  const itemsResult = await query<ItemDbRow>(
    `SELECT id,
            text,
            done,
            TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date,
            position
     FROM items
     WHERE list_id = $1
     ORDER BY done ASC, position ASC, created_at ASC, id ASC`,
    [listId],
  );
  const items = itemsResult.rows.map((row) => ({
    id: row.id,
    text: row.text,
    done: row.done,
    dueDate: row.due_date,
    position: row.position,
  }));
  const initialToday = getLocalIsoDate();

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <Link
          href="/lists"
          className="mb-4 inline-block text-sm text-blue-600 hover:underline dark:text-blue-400"
        >
          ← All lists
        </Link>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <RenameListForm listId={list.id} currentName={list.name} />
          <ConfirmForm
            action={deleteListAction}
            title="Delete list?"
            message={`Delete "${list.name}" and all of its items? This cannot be undone.`}
            confirmLabel="Delete list"
            fields={<input type="hidden" name="listId" value={list.id} />}
            triggerClassName="rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-900/30"
          >
            Delete list
          </ConfirmForm>
        </div>

        <form action={addItemAction} className="mb-6 flex flex-col gap-2 sm:flex-row">
          <input type="hidden" name="listId" value={list.id} />
          <input
            name="text"
            required
            maxLength={500}
            placeholder="Add an item…"
            autoComplete="off"
            className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
          />
          <div className="flex gap-2">
            <input
              name="dueDate"
              type="date"
              aria-label="Due date (optional)"
              title="Due date (optional)"
              className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-2.5 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 sm:flex-initial"
            />
            <button
              type="submit"
              className="shrink-0 rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
            >
              Add
            </button>
          </div>
        </form>

        <ListItems
          listId={list.id}
          items={items}
          initialToday={initialToday}
        />
      </main>
    </>
  );
}

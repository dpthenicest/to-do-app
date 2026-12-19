import Link from "next/link";
import { notFound } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import ConfirmForm from "@/components/ConfirmForm";
import ItemRow from "@/components/ItemRow";
import RenameListForm from "@/components/RenameListForm";
import { requireUser } from "@/lib/auth";
import { addItemAction, deleteListAction } from "@/lib/actions/lists";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  return { title: `List – To-Do App (${id})` };
}

interface ItemRowData {
  id: number;
  text: string;
  done: boolean;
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

  const itemsResult = await query<ItemRowData>(
    `SELECT id, text, done
     FROM items
     WHERE list_id = $1
     ORDER BY done ASC, created_at ASC, id ASC`,
    [listId],
  );
  const items = itemsResult.rows;
  const openCount = items.filter((item) => !item.done).length;

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <Link href="/lists" className="mb-4 inline-block text-sm text-blue-600 hover:underline dark:text-blue-400">
          ← All lists
        </Link>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <RenameListForm listId={list.id} currentName={list.name} />
          <ConfirmForm
            action={deleteListAction}
            message={`Delete the list "${list.name}" and all of its items? This cannot be undone.`}
          >
            <input type="hidden" name="listId" value={list.id} />
            <button
              type="submit"
              className="rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-900/30"
            >
              Delete list
            </button>
          </ConfirmForm>
        </div>

        <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
          {openCount === 0
            ? "Everything is done 🎉"
            : `${openCount} open item${openCount === 1 ? "" : "s"}`}
        </p>

        <form action={addItemAction} className="mb-6 flex gap-2">
          <input type="hidden" name="listId" value={list.id} />
          <input
            name="text"
            required
            maxLength={500}
            placeholder="Add an item…"
            autoComplete="off"
            className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
          />
          <button
            type="submit"
            className="shrink-0 rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
          >
            Add
          </button>
        </form>

        {items.length === 0 ? (
          <p className="text-gray-600 dark:text-gray-400">
            This list is empty. Add your first item above.
          </p>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <ItemRow key={item.id} item={item} listId={list.id} />
            ))}
          </ul>
        )}
      </main>
    </>
  );
}

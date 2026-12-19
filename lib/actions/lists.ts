"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { isValidIsoDate } from "@/lib/dates";
import { query } from "@/lib/db";

async function revalidateListViews(listId?: number) {
  revalidatePath("/lists");
  if (listId) revalidatePath(`/lists/${listId}`);
}

function parseIntParam(formData: FormData, key: string): number | null {
  const value = Number(formData.get(key));
  return Number.isInteger(value) && value > 0 ? value : null;
}

function parseDueDateParam(formData: FormData, key: string): string | null {
  const raw = String(formData.get(key) ?? "").trim();
  if (!raw || !isValidIsoDate(raw)) return null;
  return raw;
}

export interface ListFormState {
  error?: string;
}

export async function createListAction(
  _prev: ListFormState,
  formData: FormData,
): Promise<ListFormState> {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();

  if (!name) return { error: "List name cannot be empty." };
  if (name.length > 100) return { error: "List name must be 100 characters or fewer." };

  await query("INSERT INTO lists (user_id, name) VALUES ($1, $2)", [user.id, name]);
  await revalidateListViews();
  return {};
}

export async function renameListAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const listId = parseIntParam(formData, "listId");
  const name = String(formData.get("name") ?? "").trim();

  if (listId && name && name.length <= 100) {
    await query(
      "UPDATE lists SET name = $1 WHERE id = $2 AND user_id = $3",
      [name, listId, user.id],
    );
    await revalidateListViews(listId);
  }
}

export async function deleteListAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const listId = parseIntParam(formData, "listId");

  if (listId) {
    // Ownership is enforced by the user_id filter; rows that are not the
    // signed-in user's simply match nothing and are left untouched.
    await query("DELETE FROM lists WHERE id = $1 AND user_id = $2", [
      listId,
      user.id,
    ]);
    await revalidateListViews(listId);
  }

  redirect("/lists");
}

export async function addItemAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const listId = parseIntParam(formData, "listId");
  const text = String(formData.get("text") ?? "").trim();
  const dueDate = parseDueDateParam(formData, "dueDate");

  if (!listId || !text || text.length > 500) return;

  await query(
    `INSERT INTO items (list_id, text, due_date, position)
     SELECT $1, $2, $3::date, COALESCE((SELECT MAX(position) + 1 FROM items WHERE list_id = $1), 0)
     WHERE EXISTS (SELECT 1 FROM lists WHERE id = $1 AND user_id = $4)`,
    [listId, text, dueDate, user.id],
  );
  await revalidateListViews(listId);
}

export async function updateItemAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const itemId = parseIntParam(formData, "itemId");
  const listId = parseIntParam(formData, "listId");
  const text = String(formData.get("text") ?? "").trim();
  const dueDate = parseDueDateParam(formData, "dueDate");

  if (!itemId || !listId || !text || text.length > 500) return;

  await query(
    `UPDATE items SET text = $1, due_date = $2::date
     WHERE id = $3
       AND list_id = $4
       AND EXISTS (SELECT 1 FROM lists WHERE id = $4 AND user_id = $5)`,
    [text, dueDate, itemId, listId, user.id],
  );
  await revalidateListViews(listId);
}

export async function toggleItemAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const itemId = parseIntParam(formData, "itemId");
  const listId = parseIntParam(formData, "listId");

  if (!itemId || !listId) return;

  await query(
    `UPDATE items SET done = NOT done
     WHERE id = $1
       AND list_id = $2
       AND EXISTS (SELECT 1 FROM lists WHERE id = $2 AND user_id = $3)`,
    [itemId, listId, user.id],
  );
  await revalidateListViews(listId);
}

export async function deleteItemAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const itemId = parseIntParam(formData, "itemId");
  const listId = parseIntParam(formData, "listId");

  if (!itemId || !listId) return;

  await query(
    `DELETE FROM items
     WHERE id = $1
       AND list_id = $2
       AND EXISTS (SELECT 1 FROM lists WHERE id = $2 AND user_id = $3)`,
    [itemId, listId, user.id],
  );
  await revalidateListViews(listId);
}

export async function clearCompletedAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const listId = parseIntParam(formData, "listId");

  if (!listId) return;

  await query(
    `DELETE FROM items
     WHERE list_id = $1
       AND done = TRUE
       AND EXISTS (SELECT 1 FROM lists WHERE id = $1 AND user_id = $2)`,
    [listId, user.id],
  );
  await revalidateListViews(listId);
}

export async function reorderItemsAction(
  listId: number,
  orderedIds: number[],
): Promise<void> {
  const user = await requireUser();

  if (!Number.isInteger(listId) || listId <= 0) return;
  if (!Array.isArray(orderedIds) || orderedIds.length === 0 || orderedIds.length > 5000) {
    return;
  }

  const cleanIds: number[] = [];
  const seen = new Set<number>();
  for (const raw of orderedIds) {
    const id = Number(raw);
    if (!Number.isInteger(id) || id <= 0 || seen.has(id)) return;
    seen.add(id);
    cleanIds.push(id);
  }

  const positions = cleanIds.map((_, idx) => idx);

  await query(
    `UPDATE items AS i
     SET position = v.pos
     FROM unnest($1::int[], $2::int[]) AS v(id, pos)
     WHERE i.id = v.id
       AND i.list_id = $3
       AND EXISTS (SELECT 1 FROM lists WHERE id = $3 AND user_id = $4)`,
    [cleanIds, positions, listId, user.id],
  );
  await revalidateListViews(listId);
}

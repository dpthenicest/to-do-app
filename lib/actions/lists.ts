"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";

async function revalidateListViews(listId?: number) {
  revalidatePath("/lists");
  if (listId) revalidatePath(`/lists/${listId}`);
}

function parseIntParam(formData: FormData, key: string): number | null {
  const value = Number(formData.get(key));
  return Number.isInteger(value) && value > 0 ? value : null;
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

  if (listId && name) {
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

  if (!listId || !text) return;

  await query(
    `INSERT INTO items (list_id, text)
     SELECT $1, $2
     WHERE EXISTS (SELECT 1 FROM lists WHERE id = $1 AND user_id = $3)`,
    [listId, text, user.id],
  );
  await revalidateListViews(listId);
}

export async function updateItemTextAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const itemId = parseIntParam(formData, "itemId");
  const listId = parseIntParam(formData, "listId");
  const text = String(formData.get("text") ?? "").trim();

  if (!itemId || !listId || !text) return;

  await query(
    `UPDATE items SET text = $1
     WHERE id = $2
       AND EXISTS (SELECT 1 FROM lists WHERE id = items.list_id AND user_id = $3)`,
    [text, itemId, user.id],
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
       AND EXISTS (SELECT 1 FROM lists WHERE id = items.list_id AND user_id = $2)`,
    [itemId, user.id],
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
       AND EXISTS (SELECT 1 FROM lists WHERE id = items.list_id AND user_id = $2)`,
    [itemId, user.id],
  );
  await revalidateListViews(listId);
}

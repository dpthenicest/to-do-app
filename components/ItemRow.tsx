"use client";

import { useState } from "react";
import {
  deleteItemAction,
  toggleItemAction,
  updateItemTextAction,
} from "@/lib/actions/lists";

export interface ItemRowData {
  id: number;
  text: string;
  done: boolean;
}

interface ItemRowProps {
  item: ItemRowData;
  listId: number;
}

export default function ItemRow({ item, listId }: ItemRowProps) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(item.text);

  const iconButtonClass =
    "rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800";

  return (
    <li className="flex items-center gap-3 rounded-md border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900">
      <form action={toggleItemAction}>
        <input type="hidden" name="itemId" value={item.id} />
        <input type="hidden" name="listId" value={listId} />
        <input
          type="checkbox"
          checked={item.done}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          aria-label={item.done ? `Mark "${item.text}" as not done` : `Mark "${item.text}" as done`}
          className="size-5 shrink-0 cursor-pointer accent-blue-600"
        />
      </form>

      <div className="min-w-0 flex-1">
        {editing ? (
          <form
            action={updateItemTextAction}
            className="flex flex-wrap items-center gap-2"
            onSubmit={() => setEditing(false)}
          >
            <input type="hidden" name="itemId" value={item.id} />
            <input type="hidden" name="listId" value={listId} />
            <input
              name="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
              required
              autoFocus
              className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
            />
            <button type="submit" className="rounded-md bg-blue-600 px-2 py-1 text-xs font-medium text-white hover:bg-blue-700">
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setText(item.text);
                setEditing(false);
              }}
              className={iconButtonClass}
            >
              Cancel
            </button>
          </form>
        ) : (
          <span
            className={
              item.done
                ? "block truncate text-gray-400 line-through"
                : "block truncate text-gray-900 dark:text-gray-100"
            }
          >
            {item.text}
          </span>
        )}
      </div>

      {!editing ? (
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={`Edit "${item.text}"`}
            className={iconButtonClass}
          >
            Edit
          </button>
          <form action={deleteItemAction}>
            <input type="hidden" name="itemId" value={item.id} />
            <input type="hidden" name="listId" value={listId} />
            <button
              type="submit"
              aria-label={`Delete "${item.text}"`}
              className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-900/30"
            >
              Delete
            </button>
          </form>
        </div>
      ) : null}
    </li>
  );
}

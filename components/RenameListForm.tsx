"use client";

import { useState } from "react";
import { renameListAction } from "@/lib/actions/lists";

interface RenameListFormProps {
  listId: number;
  currentName: string;
}

export default function RenameListForm({
  listId,
  currentName,
}: RenameListFormProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(currentName);

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
      {editing ? (
        <form
          action={renameListAction}
          className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
          onSubmit={() => setEditing(false)}
        >
          <input type="hidden" name="listId" value={listId} />
          <input
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            maxLength={100}
            required
            className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-lg font-semibold text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
          />
          <button
            type="submit"
            className="rounded-md bg-blue-600 px-3 py-1 text-sm font-medium text-white hover:bg-blue-700"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setName(currentName);
              setEditing(false);
            }}
            className="rounded-md border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
        </form>
      ) : (
        <>
          <h1 className="min-w-0 break-words text-xl font-semibold text-gray-900 dark:text-gray-100 sm:text-2xl">
            {currentName}
          </h1>
          <button
            type="button"
            onClick={() => {
              setName(currentName);
              setEditing(true);
            }}
            aria-label="Rename list"
            className="rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Rename
          </button>
        </>
      )}
    </div>
  );
}

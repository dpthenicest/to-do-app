"use client";

import { useActionState } from "react";
import { createListAction, type ListFormState } from "@/lib/actions/lists";

export default function CreateListForm() {
  const [state, formAction, pending] = useActionState<ListFormState, FormData>(
    createListAction,
    {},
  );

  return (
    <form action={formAction} className="space-y-2">
      <label htmlFor="list-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
        New list
      </label>
      <div className="flex gap-2">
        <input
          id="list-name"
          name="name"
          required
          maxLength={100}
          placeholder="e.g. Groceries"
          className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 rounded-md bg-blue-600 px-4 py-2 font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add list"}
        </button>
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

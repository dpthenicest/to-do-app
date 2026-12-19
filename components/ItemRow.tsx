"use client";

import { useState, type DragEvent } from "react";
import {
  deleteItemAction,
  toggleItemAction,
  updateItemAction,
} from "@/lib/actions/lists";
import { formatDueDate } from "@/lib/dates";

export interface ItemRowData {
  id: number;
  text: string;
  done: boolean;
  dueDate: string | null;
  position: number;
}

interface ItemRowProps {
  item: ItemRowData;
  listId: number;
  today: string;
  isDragging: boolean;
  isDragOver: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDragStart: (event: DragEvent<HTMLLIElement>) => void;
  onDragOver: (event: DragEvent<HTMLLIElement>) => void;
  onDragLeave: () => void;
  onDrop: (event: DragEvent<HTMLLIElement>) => void;
  onDragEnd: () => void;
}

export default function ItemRow({
  item,
  listId,
  today,
  isDragging,
  isDragOver,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
}: ItemRowProps) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(item.text);
  const [dueDate, setDueDate] = useState(item.dueDate ?? "");

  const isOverdue = Boolean(!item.done && item.dueDate && item.dueDate < today);
  const isDueToday = Boolean(!item.done && item.dueDate && item.dueDate === today);

  const iconButtonClass =
    "rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-30 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800";

  const rowClasses = [
    "flex items-start gap-2 rounded-md border px-2.5 py-2 transition sm:items-center sm:gap-3 sm:px-3",
    isOverdue
      ? "border-red-300 bg-red-50/70 dark:border-red-800 dark:bg-red-950/40"
      : "border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900",
    isDragging ? "opacity-40" : "",
    isDragOver ? "ring-2 ring-blue-500 ring-offset-1 dark:ring-offset-gray-950" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <li
      draggable={!editing}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={rowClasses}
    >
      <div className="mt-0.5 flex shrink-0 items-center gap-1.5 sm:mt-0">
        {!editing ? (
          <span
            title="Drag to reorder"
            aria-hidden="true"
            className="hidden cursor-grab select-none px-0.5 text-gray-400 active:cursor-grabbing dark:text-gray-500 sm:inline-block"
          >
            ⋮⋮
          </span>
        ) : null}

        <form action={toggleItemAction} className="flex items-center">
          <input type="hidden" name="itemId" value={item.id} />
          <input type="hidden" name="listId" value={listId} />
          <input
            type="checkbox"
            checked={item.done}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
            aria-label={
              item.done
                ? `Mark "${item.text}" as not done`
                : `Mark "${item.text}" as done`
            }
            className="size-5 shrink-0 cursor-pointer accent-blue-600"
          />
        </form>
      </div>

      <div className="min-w-0 flex-1">
        {editing ? (
          <form
            action={updateItemAction}
            className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center"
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
            <input
              name="dueDate"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-label="Due date"
              className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs text-gray-700 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setText(item.text);
                  setDueDate(item.dueDate ?? "");
                  setEditing(false);
                }}
                className={iconButtonClass}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="min-w-0">
            <span
              className={
                item.done
                  ? "block break-words text-gray-400 line-through dark:text-gray-500"
                  : "block break-words text-gray-900 dark:text-gray-100"
              }
            >
              {item.text}
            </span>
            {item.dueDate ? (
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                <span
                  className={
                    isOverdue
                      ? "font-medium text-red-700 dark:text-red-400"
                      : isDueToday
                        ? "font-medium text-amber-700 dark:text-amber-400"
                        : "text-gray-500 dark:text-gray-400"
                  }
                >
                  Due {formatDueDate(item.dueDate)}
                </span>
                {isOverdue ? (
                  <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    Overdue
                  </span>
                ) : isDueToday ? (
                  <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    Today
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        )}
      </div>

      {!editing ? (
        <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onMoveUp}
              disabled={!canMoveUp}
              aria-label={`Move "${item.text}" up`}
              title="Move up"
              className="rounded-md border border-gray-300 px-1.5 py-1 text-xs leading-none text-gray-600 hover:bg-gray-100 disabled:opacity-30 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800 sm:hidden"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={onMoveDown}
              disabled={!canMoveDown}
              aria-label={`Move "${item.text}" down`}
              title="Move down"
              className="rounded-md border border-gray-300 px-1.5 py-1 text-xs leading-none text-gray-600 hover:bg-gray-100 disabled:opacity-30 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800 sm:hidden"
            >
              ↓
            </button>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setText(item.text);
                setDueDate(item.dueDate ?? "");
                setEditing(true);
              }}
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
        </div>
      ) : null}
    </li>
  );
}

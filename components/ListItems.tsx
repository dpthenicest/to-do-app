"use client";

import {
  useMemo,
  useState,
  useSyncExternalStore,
  useTransition,
  type DragEvent,
} from "react";
import ItemRow, { type ItemRowData } from "@/components/ItemRow";
import {
  clearCompletedAction,
  reorderItemsAction,
} from "@/lib/actions/lists";
import { getLocalIsoDate } from "@/lib/dates";

type Filter = "all" | "open" | "done";

interface ListItemsProps {
  listId: number;
  items: ItemRowData[];
  initialToday: string;
}

const noopSubscribe = () => () => {};

function moveItem<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  const next = list.slice();
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export default function ListItems({
  listId,
  items,
  initialToday,
}: ListItemsProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [optimisticIds, setOptimisticIds] = useState<number[] | null>(null);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  const [isReordering, startTransition] = useTransition();

  // Matches SSR on initial hydration, then switches to the browser's local date.
  const today = useSyncExternalStore(
    noopSubscribe,
    () => getLocalIsoDate(),
    () => initialToday,
  );

  const orderedItems = useMemo(() => {
    if (!optimisticIds) return items;
    const byId = new Map(items.map((item) => [item.id, item]));
    const result: ItemRowData[] = [];
    for (const id of optimisticIds) {
      const found = byId.get(id);
      if (found) {
        result.push(found);
        byId.delete(id);
      }
    }
    for (const remaining of byId.values()) {
      result.push(remaining);
    }
    // Preserve open-items-before-done invariant.
    return [...result.filter((i) => !i.done), ...result.filter((i) => i.done)];
  }, [items, optimisticIds]);

  const openCount = orderedItems.filter((item) => !item.done).length;
  const doneCount = orderedItems.length - openCount;
  const overdueCount = orderedItems.filter(
    (item) => !item.done && item.dueDate && item.dueDate < today,
  ).length;

  const visibleItems = orderedItems.filter((item) => {
    if (filter === "open") return !item.done;
    if (filter === "done") return item.done;
    return true;
  });

  function commitOrder(nextOrdered: ItemRowData[]) {
    const nextIds = nextOrdered.map((item) => item.id);
    setOptimisticIds(nextIds);
    startTransition(async () => {
      try {
        await reorderItemsAction(listId, nextIds);
      } finally {
        setOptimisticIds(null);
      }
    });
  }

  function handleReorderWithinGroup(sourceId: number, targetId: number) {
    if (sourceId === targetId) return;
    const source = orderedItems.find((i) => i.id === sourceId);
    const target = orderedItems.find((i) => i.id === targetId);
    if (!source || !target || source.done !== target.done) return;

    const group = orderedItems.filter((i) => i.done === source.done);
    const otherGroup = orderedItems.filter((i) => i.done !== source.done);
    const fromIdx = group.findIndex((i) => i.id === sourceId);
    const toIdx = group.findIndex((i) => i.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const nextGroup = moveItem(group, fromIdx, toIdx);
    const nextAll = source.done
      ? [...otherGroup, ...nextGroup]
      : [...nextGroup, ...otherGroup];
    commitOrder(nextAll);
  }

  function handleMoveStep(itemId: number, direction: -1 | 1) {
    const item = orderedItems.find((i) => i.id === itemId);
    if (!item) return;
    const group = orderedItems.filter((i) => i.done === item.done);
    const idx = group.findIndex((i) => i.id === itemId);
    const targetIdx = idx + direction;
    if (idx === -1 || targetIdx < 0 || targetIdx >= group.length) return;
    handleReorderWithinGroup(itemId, group[targetIdx].id);
  }

  function handleDragStart(itemId: number, event: DragEvent<HTMLLIElement>) {
    setDraggedId(itemId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(itemId));
  }

  function handleDragOver(target: ItemRowData, event: DragEvent<HTMLLIElement>) {
    if (draggedId === null) return;
    const source = orderedItems.find((i) => i.id === draggedId);
    if (!source || source.done !== target.done) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dragOverId !== target.id) setDragOverId(target.id);
  }

  function handleDrop(target: ItemRowData, event: DragEvent<HTMLLIElement>) {
    event.preventDefault();
    const fallbackId = Number(event.dataTransfer.getData("text/plain"));
    const sourceId = draggedId ?? (Number.isInteger(fallbackId) ? fallbackId : null);
    setDraggedId(null);
    setDragOverId(null);
    if (sourceId !== null) {
      handleReorderWithinGroup(sourceId, target.id);
    }
  }

  function handleDragEnd() {
    setDraggedId(null);
    setDragOverId(null);
  }

  const filterOptions: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: orderedItems.length },
    { key: "open", label: "Open", count: openCount },
    { key: "done", label: "Done", count: doneCount },
  ];

  const openIds = orderedItems.filter((i) => !i.done).map((i) => i.id);
  const doneIds = orderedItems.filter((i) => i.done).map((i) => i.id);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {orderedItems.length === 0
            ? "No items yet"
            : openCount === 0
              ? "Everything is done 🎉"
              : `${openCount} open item${openCount === 1 ? "" : "s"}`}
          {overdueCount > 0 ? (
            <span className="ml-2 font-medium text-red-600 dark:text-red-400">
              · {overdueCount} overdue
            </span>
          ) : null}
        </p>

        {isReordering ? (
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Saving order…
          </span>
        ) : null}
      </div>

      {orderedItems.length > 0 ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Filter items"
            className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5 dark:border-gray-700 dark:bg-gray-900"
          >
            {filterOptions.map((option) => {
              const active = filter === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(option.key)}
                  className={
                    active
                      ? "rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white shadow-sm"
                      : "rounded-md px-3 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                  }
                >
                  {option.label} ({option.count})
                </button>
              );
            })}
          </div>

          {doneCount > 0 ? (
            <form action={clearCompletedAction}>
              <input type="hidden" name="listId" value={listId} />
              <button
                type="submit"
                className="rounded-md border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Clear completed ({doneCount})
              </button>
            </form>
          ) : null}
        </div>
      ) : null}

      {orderedItems.length === 0 ? (
        <p className="text-gray-600 dark:text-gray-400">
          This list is empty. Add your first item above.
        </p>
      ) : visibleItems.length === 0 ? (
        <p className="rounded-md border border-dashed border-gray-300 px-4 py-6 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
          {filter === "open" ? "No open items left." : "No completed items yet."}
        </p>
      ) : (
        <>
          <ul className="space-y-2">
            {visibleItems.map((item) => {
              const groupIds = item.done ? doneIds : openIds;
              const groupIdx = groupIds.indexOf(item.id);
              return (
                <ItemRow
                  key={item.id}
                  item={item}
                  listId={listId}
                  today={today}
                  isDragging={draggedId === item.id}
                  isDragOver={dragOverId === item.id && draggedId !== item.id}
                  canMoveUp={groupIdx > 0}
                  canMoveDown={groupIdx < groupIds.length - 1}
                  onMoveUp={() => handleMoveStep(item.id, -1)}
                  onMoveDown={() => handleMoveStep(item.id, 1)}
                  onDragStart={(e) => handleDragStart(item.id, e)}
                  onDragOver={(e) => handleDragOver(item, e)}
                  onDragLeave={() => {
                    if (dragOverId === item.id) setDragOverId(null);
                  }}
                  onDrop={(e) => handleDrop(item, e)}
                  onDragEnd={handleDragEnd}
                />
              );
            })}
          </ul>
          {orderedItems.length > 1 ? (
            <p className="mt-3 hidden text-xs text-gray-500 dark:text-gray-400 sm:block">
              Tip: drag the ⋮⋮ handle to reorder items within open or done sections.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}

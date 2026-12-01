import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useMemo, useState } from "react";

import { STAGE_KEYS, stageName, type Stage } from "../../shared/lib/stages";
import type { Deal } from "../deals/api";
import { Column, columnId } from "./Column";
import { CardBody } from "./DealCard";
import { columnsFrom, type Columns } from "./reorder";
import { useMoveDeal } from "./api";

const dealIdOf = (id: UniqueIdentifier) => Number(String(id).replace("deal-", ""));
const isColumn = (id: UniqueIdentifier) => String(id).startsWith("col-");

/** Keyboard moves (P6): Left and Right jump to the top of the next column; Up and Down swap places
 *  with the card above or below. Positions are read from the page as it looks now, so a move never
 *  depends on dnd-kit having measured the board first. */
const keyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  const arrows = ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"];
  if (!arrows.includes(event.code)) return sortableKeyboardCoordinates(event, args);
  event.preventDefault();
  const { active, collisionRect, activeNode, droppableContainers } = args.context;
  const held = collisionRect ?? activeNode?.getBoundingClientRect();
  if (!held) return undefined;
  const middleX = held.left + held.width / 2;
  const middleY = held.top + held.height / 2;
  const rects = (columns: boolean) =>
    droppableContainers
      .getEnabled()
      .filter((c) => isColumn(c.id) === columns && c.id !== active?.id)
      .map((c) => c.node.current?.getBoundingClientRect())
      .filter((r): r is DOMRect => !!r);

  let target: { left: number; top: number } | undefined;
  if (event.code === "ArrowRight" || event.code === "ArrowLeft") {
    const columns = rects(true).sort((p, q) => p.left - q.left);
    const next =
      event.code === "ArrowRight"
        ? columns.find((r) => r.left > middleX)
        : [...columns].reverse().find((r) => r.right < middleX);
    if (next) target = { left: next.left + (next.width - held.width) / 2, top: next.top + 2 };
  } else {
    const sameColumn = rects(false).filter((r) => r.left <= middleX && r.right >= middleX);
    const next =
      event.code === "ArrowUp"
        ? sameColumn
            .filter((r) => r.top + r.height / 2 < middleY - 4)
            .sort((p, q) => q.top - p.top)[0]
        : sameColumn
            .filter((r) => r.top + r.height / 2 > middleY + 4)
            .sort((p, q) => p.top - q.top)[0];
    if (next) target = { left: held.left, top: next.top };
  }
  if (!target) return undefined;
  // Move by the distance from where the card is to where it should go.
  return {
    x: args.currentCoordinates.x + (target.left - held.left),
    y: args.currentCoordinates.y + (target.top - held.top),
  };
};

/** The drag state: while a card is held, its column and place are tracked here; when it's dropped,
 *  the move is saved with an optimistic update. Returns the columns to show. */
export function useBoardDrag(deals: Deal[]) {
  const move = useMoveDeal();
  const saved = useMemo(() => columnsFrom(deals), [deals]);
  const [dragging, setDragging] = useState<Columns | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const columns = dragging ?? saved;

  const stageOf = (id: UniqueIdentifier, cols: Columns): Stage | undefined => {
    if (isColumn(id)) return String(id).slice(4) as Stage;
    const dealId = dealIdOf(id);
    return STAGE_KEYS.find((s) => cols[s].includes(dealId));
  };

  const onDragStart = ({ active }: DragStartEvent) => {
    setActiveId(dealIdOf(active.id));
    setDragging(saved);
  };

  // Across columns: move the card into the column it's over, at the place it's over.
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    setDragging((cols) => {
      if (!cols) return cols;
      const from = stageOf(active.id, cols);
      const to = stageOf(over.id, cols);
      if (!from || !to || from === to) return cols;
      const dealId = dealIdOf(active.id);
      const target = cols[to];
      let index = target.length;
      if (!isColumn(over.id)) {
        const overIndex = target.indexOf(dealIdOf(over.id));
        const translated = active.rect.current.translated;
        const below = translated ? translated.top > over.rect.top + over.rect.height / 2 : false;
        index = overIndex + (below ? 1 : 0);
      }
      return {
        ...cols,
        [from]: cols[from].filter((id) => id !== dealId),
        [to]: [...target.slice(0, index), dealId, ...target.slice(index)],
      };
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const cols = dragging;
    setActiveId(null);
    setDragging(null);
    if (!cols || !over) return;
    const dealId = dealIdOf(active.id);
    const stage = stageOf(active.id, cols);
    if (!stage) return;
    // Within a column: put it where the card it's over is.
    let column = cols[stage];
    if (!isColumn(over.id) && stageOf(over.id, cols) === stage) {
      const from = column.indexOf(dealId);
      const to = column.indexOf(dealIdOf(over.id));
      if (from !== to) {
        column = [...column];
        column.splice(from, 1);
        column.splice(to, 0, dealId);
      }
    }
    const index = column.indexOf(dealId);
    const original = deals.find((d) => d.id === dealId);
    if (original && original.stage === stage && saved[stage].indexOf(dealId) === index) return;
    move(dealId, stage, index);
  };

  const onDragCancel = () => {
    setActiveId(null);
    setDragging(null);
  };

  const active = activeId === null ? undefined : deals.find((d) => d.id === activeId);
  const activeStage =
    activeId === null ? undefined : STAGE_KEYS.find((s) => columns[s].includes(activeId));
  return {
    columns,
    active,
    activeStage,
    handlers: { onDragStart, onDragOver, onDragEnd, onDragCancel },
  };
}

interface BoardProps {
  board: Record<Stage, Deal[]>;
  drag: ReturnType<typeof useBoardDrag>;
  onAdd: (stage: Stage) => void;
  onOpen: (deal: Deal) => void;
}

export function Board({ board, drag, onAdd, onOpen }: BoardProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    // Space picks a card up and drops it; Enter is left free to open the card.
    useSensor(KeyboardSensor, {
      coordinateGetter: keyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Tab"] },
    }),
  );
  const nameOf = (id: UniqueIdentifier) =>
    board[drag.activeStage ?? "new"]?.find((d) => `deal-${d.id}` === id)?.name ??
    drag.active?.name ??
    "the deal";
  const where = (id: UniqueIdentifier | undefined) => {
    if (id === undefined) return "";
    const stage = drag.activeStage;
    return stage ? ` in ${stageName(stage)}` : String(id);
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${nameOf(active.id)} is now${where(over.id)}.` : ""),
    onDragEnd: ({ active, over }) =>
      over ? `Dropped ${nameOf(active.id)}${where(over.id)}.` : "Move cancelled.",
    onDragCancel: ({ active }) => `Moving ${nameOf(active.id)} was cancelled.`,
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      accessibility={{ announcements }}
      {...drag.handlers}
    >
      <div className="board" aria-label="Pipeline board">
        {STAGE_KEYS.map((stage) => (
          <Column
            key={stage}
            stage={stage}
            deals={board[stage]}
            highlight={!!drag.active && drag.activeStage === stage}
            onAdd={onAdd}
            onOpen={onOpen}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {drag.active ? (
          <article className={`card lift ${drag.active.late ? "is-late" : ""}`}>
            <CardBody
              deal={
                board[drag.activeStage ?? drag.active.stage]?.find(
                  (d) => d.id === drag.active!.id,
                ) ?? drag.active
              }
            />
          </article>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

export { columnId };

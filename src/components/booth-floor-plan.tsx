"use client";

import { Fragment, useEffect, useState } from "react";

import {
  BoothZone,
  COLUMN_WEIGHTS,
  ROW_WEIGHTS,
  renderBoothPreview,
} from "./render-booth-preview";

const LABEL_STORAGE_KEY = "booth-floor-plan-labels";
const VISIT_STORAGE_KEY = "booth-floor-plan-visit";
const EVENT_START = new Date(2026, 11, 11);
const SESSIONS = Array.from({ length: 11 }, (_, index) => {
  return `${String(11 + index).padStart(2, "0")}:00`;
});

type VisitInfo = {
  date: string;
  session: string;
  name: string;
};

const EMPTY_VISIT: VisitInfo = { date: "", session: "", name: "" };

const FLOOR_PLAN = [
  "XDDDDDDDDDX",
  "ROOOOOOOOOL",
  "ROUUUOUUUOL",
  "RODDDODDDOL",
  "ROOOOOOOOOL",
  "ROUUUOUUUOL",
  "RODDDODDDOL",
  "ROOOOOOOOOL",
  "ROUUUOUUUOL",
  "RODDDODDDOL",
  "COOOOOOOOOO",
  "COOOOOOOOOO",
  "CCCCTTOOOOO",
] as const;

const COLUMNS = FLOOR_PLAN[0].length;
const ROWS = FLOOR_PLAN.length;

const HORIZONTAL_FACING = {
  U: "up",
  D: "down",
  X: "none",
} as const;

const VERTICAL_FACING = {
  L: "left",
  R: "right",
} as const;

type Facing =
  | (typeof HORIZONTAL_FACING)[keyof typeof HORIZONTAL_FACING]
  | (typeof VERTICAL_FACING)[keyof typeof VERTICAL_FACING];

type Cabinet = {
  key: string;
  column: number;
  row: number;
  columnSpan: number;
  rowSpan: number;
  facing: Facing;
};

const PRODUCT_EDGE: Record<Facing, string> = {
  up: "inset-x-0 top-0 h-1.5",
  down: "inset-x-0 bottom-0 h-1.5",
  left: "inset-y-0 left-0 w-1.5",
  right: "inset-y-0 right-0 w-1.5",
  none: "hidden",
};

const INPUT_POSITION: Record<Exclude<Facing, "none">, string> = {
  up: "bottom-[calc(50%+3px)] left-0 right-0 h-[165%]",
  down: "top-[calc(50%+3px)] left-0 right-0 h-[165%]",
  left: "right-[calc(100%+3px)] top-0 h-full w-8 [writing-mode:vertical-rl]",
  right: "left-[calc(100%+3px)] top-0 h-full w-8 [writing-mode:vertical-lr]",
};

const CABINET_BOX: Record<Facing, string> = {
  up: "inset-x-0 bottom-0 h-1/2",
  down: "inset-x-0 top-0 h-1/2",
  left: "inset-0",
  right: "inset-0",
  none: "inset-x-0 top-0 h-1/2",
};

const INPUT_LABEL: Record<Exclude<Facing, "none">, string> = {
  up: "上方商品",
  down: "下方商品",
  left: "左方商品",
  right: "右方商品",
};

const ZONE_LABEL = {
  C: "櫃台",
  T: "領票區",
} as const;

function buildCabinets(): Cabinet[] {
  const cabinets: Cabinet[] = [];

  FLOOR_PLAN.forEach((line, row) => {
    [...line].forEach((cell, column) => {
      if (!(cell in HORIZONTAL_FACING)) return;
      const facing = HORIZONTAL_FACING[cell as keyof typeof HORIZONTAL_FACING];
      cabinets.push({
        key: `${cell}-${row}-${column}`,
        column,
        row,
        columnSpan: 1,
        rowSpan: 1,
        facing,
      });
    });
  });

  for (let column = 0; column < COLUMNS; column++) {
    for (let row = 0; row < ROWS; row++) {
      const cell = FLOOR_PLAN[row][column];
      if (!(cell in VERTICAL_FACING)) continue;
      const facing = VERTICAL_FACING[cell as keyof typeof VERTICAL_FACING];
      let rowSpan = 1;
      while (rowSpan < 3 && FLOOR_PLAN[row + rowSpan]?.[column] === cell) {
        rowSpan += 1;
      }
      cabinets.push({
        key: `${cell}-${row}-${column}`,
        column,
        row,
        columnSpan: 1,
        rowSpan,
        facing,
      });
      row += rowSpan - 1;
    }
  }

  return cabinets;
}

function largestRectangle(cells: { row: number; column: number }[]) {
  const filled = new Set(cells.map((cell) => `${cell.row},${cell.column}`));
  let best = {
    labelRow: cells[0].row,
    labelColumn: cells[0].column,
    labelRowSpan: 1,
    labelColumnSpan: 1,
    area: 1,
  };

  cells.forEach((start) => {
    cells.forEach((end) => {
      if (end.row < start.row || end.column < start.column) return;
      for (let row = start.row; row <= end.row; row += 1) {
        for (let column = start.column; column <= end.column; column += 1) {
          if (!filled.has(`${row},${column}`)) return;
        }
      }
      const labelRowSpan = end.row - start.row + 1;
      const labelColumnSpan = end.column - start.column + 1;
      const area = labelRowSpan * labelColumnSpan;
      if (area <= best.area) return;
      best = {
        labelRow: start.row,
        labelColumn: start.column,
        labelRowSpan,
        labelColumnSpan,
        area,
      };
    });
  });

  return best;
}

function isZoneCell(cell: string): cell is keyof typeof ZONE_LABEL {
  return cell in ZONE_LABEL;
}

function buildZones(): BoothZone[] {
  const seen = new Set<string>();
  const zones: BoothZone[] = [];

  FLOOR_PLAN.forEach((line, row) => {
    [...line].forEach((cell, column) => {
      if (!isZoneCell(cell)) return;
      const start = `${row},${column}`;
      if (seen.has(start)) return;
      const cells: { row: number; column: number }[] = [];
      const stack = [{ row, column }];
      seen.add(start);
      while (stack.length > 0) {
        const current = stack.pop();
        if (!current) continue;
        cells.push(current);
        [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].forEach(([rowOffset, columnOffset]) => {
          const nextRow = current.row + rowOffset;
          const nextColumn = current.column + columnOffset;
          const key = `${nextRow},${nextColumn}`;
          if (
            nextRow < 0 ||
            nextColumn < 0 ||
            nextRow >= ROWS ||
            nextColumn >= COLUMNS ||
            seen.has(key) ||
            FLOOR_PLAN[nextRow][nextColumn] !== cell
          ) {
            return;
          }
          seen.add(key);
          stack.push({ row: nextRow, column: nextColumn });
        });
      }
      const { area: _area, ...labelBox } = largestRectangle(cells);
      zones.push({
        label: ZONE_LABEL[cell],
        cells,
        ...labelBox,
      });
    });
  });

  return zones;
}

const CABINETS = buildCabinets();
const ZONES = buildZones();

function downloadPreview(url: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = "商品擺放位置圖.png";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function formatDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function listSelectableDates(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const cursor = new Date(EVENT_START);
  const dates: string[] = [];
  while (cursor <= today) {
    dates.push(formatDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

function formatDateLabel(value: string) {
  const [, month, day] = value.split("-");
  return `${Number(month)}/${Number(day)}`;
}

function readStoredLabels(): Record<string, string> {
  try {
    const raw = localStorage.getItem(LABEL_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    );
  } catch {
    return {};
  }
}

function readStoredVisit(dates: string[]): VisitInfo {
  try {
    const raw = localStorage.getItem(VISIT_STORAGE_KEY);
    if (!raw) return EMPTY_VISIT;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return EMPTY_VISIT;
    const record = parsed as Partial<VisitInfo>;
    return {
      date:
        typeof record.date === "string" && dates.includes(record.date)
          ? record.date
          : "",
      session:
        typeof record.session === "string" && SESSIONS.includes(record.session)
          ? record.session
          : "",
      name: typeof record.name === "string" ? record.name : "",
    };
  } catch {
    return EMPTY_VISIT;
  }
}

export default function BoothFloorPlan() {
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [dates, setDates] = useState<string[]>([]);
  const [visit, setVisit] = useState<VisitInfo>(EMPTY_VISIT);
  const [ready, setReady] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    const selectableDates = listSelectableDates();
    setDates(selectableDates);
    setLabels(readStoredLabels());
    setVisit(readStoredVisit(selectableDates));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(LABEL_STORAGE_KEY, JSON.stringify(labels));
  }, [labels, ready]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(VISIT_STORAGE_KEY, JSON.stringify(visit));
  }, [visit, ready]);

  useEffect(() => {
    if (!previewUrl) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setPreviewUrl(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewUrl]);

  return (
    <div className="mt-6">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
          <label className="flex flex-col gap-1 text-sm">
            日期
            <select
              aria-label="日期"
              value={visit.date}
              onChange={(event) =>
                setVisit((current) => ({
                  ...current,
                  date: event.target.value,
                }))
              }
              className="min-h-11 w-full rounded-md border border-[var(--booth-edge)]/70 bg-[var(--booth-field)] px-2 py-2 text-base text-[var(--booth-text)] outline-none focus:border-[var(--booth-edge)] sm:min-h-0 sm:w-auto sm:py-1 sm:text-sm"
            >
              <option value="">請選擇</option>
              {dates.map((date) => (
                <option key={date} value={date}>
                  {formatDateLabel(date)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            場次
            <select
              aria-label="場次"
              value={visit.session}
              onChange={(event) =>
                setVisit((current) => ({
                  ...current,
                  session: event.target.value,
                }))
              }
              className="min-h-11 w-full rounded-md border border-[var(--booth-edge)]/70 bg-[var(--booth-field)] px-2 py-2 text-base text-[var(--booth-text)] outline-none focus:border-[var(--booth-edge)] sm:min-h-0 sm:w-auto sm:py-1 sm:text-sm"
            >
              <option value="">請選擇</option>
              {SESSIONS.map((session) => (
                <option key={session} value={session}>
                  {session}
                </option>
              ))}
            </select>
          </label>
          <label className="col-span-2 flex flex-col gap-1 text-sm sm:col-span-1">
            在圖片上顯示的暱稱或帳號（選填）
            <input
              aria-label="在圖片上顯示的暱稱或帳號"
              value={visit.name}
              placeholder="暱稱或帳號"
              onChange={(event) =>
                setVisit((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
              className="min-h-11 w-full rounded-md border border-[var(--booth-edge)]/70 bg-[var(--booth-field)] px-2 py-2 text-base text-[var(--booth-text)] outline-none placeholder:text-[var(--booth-placeholder)] focus:border-[var(--booth-edge)] sm:min-h-0 sm:w-40 sm:py-1 sm:text-sm"
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button
            type="button"
            onClick={() =>
              setPreviewUrl(
                renderBoothPreview(
                  CABINETS,
                  labels,
                  COLUMNS,
                  ROWS,
                  {
                    date: visit.date,
                    session: visit.session,
                    name: visit.name,
                  },
                  ZONES,
                ),
              )
            }
            className="min-h-11 rounded-md border border-[var(--booth-edge)] bg-[var(--booth-edge)] px-3 py-2 text-base text-white sm:min-h-0 sm:py-1 sm:text-sm"
          >
            產生圖片
          </button>
          <button
            type="button"
            onClick={() => {
              setLabels({});
              setVisit(EMPTY_VISIT);
            }}
            className="min-h-11 rounded-md border border-[var(--booth-edge)]/70 px-3 py-2 text-base text-[var(--booth-border)] sm:min-h-0 sm:py-1 sm:text-sm dark:text-[var(--booth-edge)]"
          >
            清除全部內容
          </button>
        </div>
      </div>
      <p className="mb-2 text-xs text-subText sm:hidden">
        平面圖可左右滑動，點選框格即可輸入商品。
      </p>
      <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:overflow-visible sm:px-0">
        <div className="min-w-[720px] rounded-md border border-[var(--booth-floor-border)] bg-[var(--booth-floor)] p-3 pb-12 sm:min-w-0">
          <div
            className="grid w-full gap-1.5"
            style={{
              gridTemplateColumns: COLUMN_WEIGHTS.map(
                (weight) => `${weight}fr`,
              ).join(" "),
              gridTemplateRows: ROW_WEIGHTS.slice(0, ROWS)
                .map((weight) => `${weight}fr`)
                .join(" "),
              aspectRatio: `${COLUMN_WEIGHTS.reduce((sum, weight) => sum + weight, 0) * 64} / ${ROW_WEIGHTS.reduce((sum, weight) => sum + weight, 0) * 42}`,
            }}
          >
            {CABINETS.map((cabinet) => (
              <div
                key={cabinet.key}
                className="relative"
                style={{
                  gridColumn: `${cabinet.column + 1} / span ${cabinet.columnSpan}`,
                  gridRow: `${cabinet.row + 1} / span ${cabinet.rowSpan}`,
                }}
              >
                <div
                  className={`absolute overflow-hidden rounded-[2px] border border-[var(--booth-border)] bg-[var(--booth-cabinet)] ${CABINET_BOX[cabinet.facing]}`}
                >
                  <span
                    className={`absolute bg-[var(--booth-edge)] ${PRODUCT_EDGE[cabinet.facing]}`}
                  />
                </div>
                {cabinet.facing !== "none" && (
                  <textarea
                    aria-label={INPUT_LABEL[cabinet.facing]}
                    rows={1}
                    value={labels[cabinet.key] ?? ""}
                    placeholder="商品"
                    onChange={(event) =>
                      setLabels((current) => ({
                        ...current,
                        [cabinet.key]: event.target.value,
                      }))
                    }
                    className={`absolute z-10 min-h-0 resize-none content-center overflow-auto rounded-sm border border-[var(--booth-edge)]/70 bg-[var(--booth-field)] px-1 py-0 text-center text-base leading-none text-[var(--booth-text)] outline-none placeholder:text-[var(--booth-placeholder)] focus:border-[var(--booth-edge)] sm:px-0.5 sm:text-[12px] sm:leading-[14px] ${INPUT_POSITION[cabinet.facing]}`}
                    style={
                      cabinet.facing === "down" && cabinet.column === 1
                        ? { left: 36 }
                        : cabinet.facing === "down" && cabinet.column === 9
                          ? { right: 36 }
                          : undefined
                    }
                  />
                )}
              </div>
            ))}
            {ZONES.map((zone) => (
              <Fragment
                key={`${zone.label}-${zone.cells[0].row}-${zone.cells[0].column}`}
              >
                {zone.cells.map((cell) => (
                  <div
                    key={`${zone.label}-border-${cell.row}-${cell.column}`}
                    className="z-[1] bg-[var(--booth-border)]"
                    style={{
                      gridColumn: cell.column + 1,
                      gridRow: cell.row + 1,
                      width: "calc(100% + 12px)",
                      height: "calc(100% + 12px)",
                      margin: -6,
                    }}
                  />
                ))}
                {zone.cells.map((cell) => (
                  <div
                    key={`${zone.label}-fill-${cell.row}-${cell.column}`}
                    className="z-[2] bg-[var(--booth-cabinet)]"
                    style={{
                      gridColumn: cell.column + 1,
                      gridRow: cell.row + 1,
                      width: "calc(100% + 10px)",
                      height: "calc(100% + 10px)",
                      margin: -5,
                    }}
                  />
                ))}
                <div
                  className="pointer-events-none z-[3] flex items-center justify-center text-sm text-[var(--booth-text)]"
                  style={{
                    gridColumn: `${zone.labelColumn + 1} / span ${zone.labelColumnSpan}`,
                    gridRow: `${zone.labelRow + 1} / span ${zone.labelRowSpan}`,
                  }}
                >
                  {zone.label}
                </div>
              </Fragment>
            ))}
          </div>
        </div>
      </div>
      {previewUrl && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/70 p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="flex max-h-full max-w-5xl flex-col items-end gap-3"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={previewUrl}
              alt="商品擺放位置圖"
              className="max-h-[calc(100dvh-7.5rem)] w-auto max-w-full object-contain"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => downloadPreview(previewUrl)}
                className="min-h-11 rounded-md border border-[var(--booth-edge)] bg-[var(--booth-edge)] px-3 py-2 text-base text-white"
              >
                下載圖片
              </button>
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                className="min-h-11 rounded-md border border-[#e7eef8]/70 px-3 py-2 text-base text-[#e7eef8]"
              >
                關閉
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

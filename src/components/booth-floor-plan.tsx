"use client";

import { useState } from "react";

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
  "XODDDODDDOX",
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
  up: "bottom-[calc(100%+2px)] left-0 right-0 h-[18px]",
  down: "top-[calc(100%+2px)] left-0 right-0 h-[18px]",
  left: "right-[calc(100%+2px)] top-0 h-full w-5 [writing-mode:vertical-rl]",
  right: "left-[calc(100%+2px)] top-0 h-full w-5 [writing-mode:vertical-rl]",
};

const INPUT_LABEL: Record<Exclude<Facing, "none">, string> = {
  up: "上方商品",
  down: "下方商品",
  left: "左方商品",
  right: "右方商品",
};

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
      const rowSpan = FLOOR_PLAN[row + 1]?.[column] === cell ? 2 : 1;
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

const CABINETS = buildCabinets();

export default function BoothFloorPlan() {
  const [labels, setLabels] = useState<Record<string, string>>({});

  return (
    <div className="mt-6 rounded-md border border-[#d9d3c7] bg-[#ece8df] p-3 pb-8 dark:border-[#3a3a3a] dark:bg-[#141414]">
      <div
        className="grid w-full gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${ROWS}, minmax(0, 1fr))`,
          aspectRatio: `${COLUMNS * 3} / ${ROWS * 2}`,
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
            <div className="absolute inset-0 overflow-hidden rounded-[2px] border border-[#6d675c] bg-[#f7f4ee] dark:border-[#b7b1a6] dark:bg-[#2a2a2a]">
              <span
                className={`absolute bg-[#8d6b3a] dark:bg-[#e2c48a] ${PRODUCT_EDGE[cabinet.facing]}`}
              />
            </div>
            {cabinet.facing !== "none" && (
              <input
                aria-label={INPUT_LABEL[cabinet.facing]}
                value={labels[cabinet.key] ?? ""}
                placeholder="商品"
                onChange={(event) =>
                  setLabels((current) => ({
                    ...current,
                    [cabinet.key]: event.target.value,
                  }))
                }
                className={`absolute z-10 rounded-sm border border-[#8d6b3a]/70 bg-[#fffdf8] px-0 text-center text-[11px] text-[#2a241c] outline-none placeholder:text-[#a89880] focus:border-[#8d6b3a] dark:border-[#e2c48a]/70 dark:bg-[#1c1c1c] dark:text-[#f3efe6] dark:placeholder:text-[#8d7d66] ${INPUT_POSITION[cabinet.facing]}`}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

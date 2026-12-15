export type BoothPreviewCabinet = {
  key: string;
  column: number;
  row: number;
  columnSpan: number;
  rowSpan: number;
  facing: "up" | "down" | "left" | "right" | "none";
};

export type BoothZone = {
  label: string;
  cells: { row: number; column: number }[];
  labelRow: number;
  labelColumn: number;
  labelRowSpan: number;
  labelColumnSpan: number;
};

export const COLUMN_WEIGHTS = [0.4, 1.5, 1, 1, 1, 1.15, 1, 1, 1, 1.5, 0.4];
export const ROW_WEIGHTS = [0.6, 1.6, 0.6, 0.6, 1.6, 0.6, 0.6, 1.6, 0.6, 0.6, 1.6, 0.8, 0.8, 1];

const COLUMN_UNIT = 64;
const ROW_UNIT = 42;
const GAP = 6;
const PAD_X = 16;
const PAD_TOP = 16;
const PAD_BOTTOM = 44;
const CAPTION_HEIGHT = 28;
const FONT_SIZE = 13;
const LINE_HEIGHT = 15;
const FONT_FAMILY = "Arial, 'Microsoft JhengHei', sans-serif";

type Palette = {
  floor: string;
  cabinet: string;
  border: string;
  edge: string;
  text: string;
};

type Track = {
  start: number;
  size: number;
};

function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const color = (name: string) => style.getPropertyValue(name).trim();
  return {
    floor: color("--booth-floor"),
    cabinet: color("--booth-cabinet"),
    border: color("--booth-border"),
    edge: color("--booth-edge"),
    text: color("--booth-text"),
  };
}

function tracks(weights: number[], origin: number, unit: number) {
  let cursor = origin;
  return weights.map((weight) => {
    const size = weight * unit;
    const track = { start: cursor, size };
    cursor += size + GAP;
    return track;
  });
}

function spanSize(items: Track[], index: number, span: number) {
  const start = items[index].start;
  const end = items[index + span - 1];
  return end.start + end.size - start;
}

function roundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const corner = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + corner, y);
  context.arcTo(x + width, y, x + width, y + height, corner);
  context.arcTo(x + width, y + height, x, y + height, corner);
  context.arcTo(x, y + height, x, y, corner);
  context.arcTo(x, y, x + width, y, corner);
  context.closePath();
}

function fitEllipsis(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
) {
  const ellipsis = "…";
  if (context.measureText(text).width <= maxWidth) return text;
  let value = text;
  while (
    value.length > 0 &&
    context.measureText(`${value}${ellipsis}`).width > maxWidth
  ) {
    value = Array.from(value).slice(0, -1).join("");
  }
  return `${value}${ellipsis}`;
}

function wrapLines(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
) {
  const characters = Array.from(text);
  const lines: string[] = [];
  let current = "";
  let lineStart = 0;

  for (let index = 0; index < characters.length; index += 1) {
    const next = `${current}${characters[index]}`;
    if (context.measureText(next).width <= maxWidth || current === "") {
      current = next;
      continue;
    }
    if (lines.length === maxLines - 1) {
      lines.push(
        fitEllipsis(context, characters.slice(lineStart).join(""), maxWidth)
      );
      return lines;
    }
    lines.push(current);
    current = characters[index];
    lineStart = index;
  }

  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawHorizontalLabel(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  width: number,
  height: number
) {
  const maxLines = Math.max(1, Math.floor(height / LINE_HEIGHT));
  context.font = `${FONT_SIZE}px ${FONT_FAMILY}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  const lines = wrapLines(context, text, Math.max(8, width - 4), maxLines);
  const blockHeight = lines.length * LINE_HEIGHT;
  let cursor = y + (height - blockHeight) / 2 + LINE_HEIGHT / 2;
  lines.forEach((line) => {
    context.fillText(line, x + width / 2, cursor);
    cursor += LINE_HEIGHT;
  });
}

function drawVerticalLabel(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
  growRight: boolean
) {
  const maxRows = Math.max(1, Math.floor((height - 4) / LINE_HEIGHT));
  const maxColumns = Math.max(1, Math.floor(width / LINE_HEIGHT));
  const capacity = maxRows * maxColumns;
  const characters = Array.from(text);
  const shown =
    characters.length > capacity
      ? [...characters.slice(0, capacity - 1), "…"]
      : characters;

  context.font = `${FONT_SIZE}px ${FONT_FAMILY}`;
  context.textAlign = "center";
  context.textBaseline = "middle";

  shown.forEach((character, index) => {
    const column = Math.floor(index / maxRows);
    const row = index % maxRows;
    const columnX = growRight
      ? x + column * LINE_HEIGHT + LINE_HEIGHT / 2
      : x + width - column * LINE_HEIGHT - LINE_HEIGHT / 2;
    const rowY = y + 2 + row * LINE_HEIGHT + LINE_HEIGHT / 2;
    context.fillText(character, columnX, rowY);
  });
}

function formatVisitDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return "";
  return `${Number(match[2])}/${Number(match[3])}`;
}

function visitCaption(date: string, session: string, name: string) {
  const parts = [];
  const formattedDate = formatVisitDate(date);
  if (formattedDate) parts.push(`日期 ${formattedDate}`);
  if (session) parts.push(`場次 ${session}`);
  if (name) parts.push(name);
  return parts.join("　");
}

function drawZone(
  context: CanvasRenderingContext2D,
  zone: BoothZone,
  columnTracks: Track[],
  rowTracks: Track[],
  palette: Palette
) {
  const outset = GAP;
  const rects = zone.cells.map((cell) => {
    const column = columnTracks[cell.column];
    const row = rowTracks[cell.row];
    return {
      x: column.start - outset,
      y: row.start - outset,
      width: column.size + outset * 2,
      height: row.size + outset * 2,
    };
  });
  context.fillStyle = palette.border;
  rects.forEach((rect) => context.fillRect(rect.x, rect.y, rect.width, rect.height));
  context.fillStyle = palette.cabinet;
  rects.forEach((rect) =>
    context.fillRect(rect.x + 1, rect.y + 1, rect.width - 2, rect.height - 2)
  );
  const x = columnTracks[zone.labelColumn].start;
  const y = rowTracks[zone.labelRow].start;
  const width = spanSize(columnTracks, zone.labelColumn, zone.labelColumnSpan);
  const height = spanSize(rowTracks, zone.labelRow, zone.labelRowSpan);
  context.fillStyle = palette.text;
  context.font = `${FONT_SIZE}px ${FONT_FAMILY}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(zone.label, x + width / 2, y + height / 2);
}

export function renderBoothPreview(
  cabinets: BoothPreviewCabinet[],
  labels: Record<string, string>,
  columns: number,
  rows: number,
  visit: { date: string; session: string; name: string } = {
    date: "",
    session: "",
    name: "",
  },
  zones: BoothZone[] = []
) {
  const caption = visitCaption(
    visit.date.trim(),
    visit.session.trim(),
    visit.name.trim(),
  );
  const captionHeight = caption ? CAPTION_HEIGHT : 0;
  const columnTracks = tracks(COLUMN_WEIGHTS.slice(0, columns), PAD_X, COLUMN_UNIT);
  const rowTracks = tracks(ROW_WEIGHTS.slice(0, rows), PAD_TOP + captionHeight, ROW_UNIT);
  const width = PAD_X + spanSize(columnTracks, 0, columns) + PAD_X;
  const height = rowTracks[rows - 1].start + rowTracks[rows - 1].size + PAD_BOTTOM;
  const canvas = document.createElement("canvas");
  const scale = 2;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext("2d");
  if (!context) return "";

  context.scale(scale, scale);
  const palette = readPalette();

  context.fillStyle = palette.floor;
  context.fillRect(0, 0, width, height);

  zones.forEach((zone) => drawZone(context, zone, columnTracks, rowTracks, palette));

  if (caption) {
    context.fillStyle = palette.text;
    context.font = `${FONT_SIZE}px ${FONT_FAMILY}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(
      fitEllipsis(context, caption, width - PAD_X * 2),
      width / 2,
      captionHeight / 2
    );
  }

  cabinets.forEach((cabinet) => {
    const x = columnTracks[cabinet.column].start;
    const y = rowTracks[cabinet.row].start;
    const boxWidth = spanSize(columnTracks, cabinet.column, cabinet.columnSpan);
    const boxHeight = spanSize(rowTracks, cabinet.row, cabinet.rowSpan);

    const horizontal =
      cabinet.facing === "up" || cabinet.facing === "down" || cabinet.facing === "none";
    const cabinetHeight = horizontal ? boxHeight / 2 : boxHeight;
    const cabinetY = cabinet.facing === "up" ? y + boxHeight / 2 : y;

    context.fillStyle = palette.cabinet;
    roundRect(context, x, cabinetY, boxWidth, cabinetHeight, 2);
    context.fill();
    context.strokeStyle = palette.border;
    context.lineWidth = 1;
    context.stroke();

    if (cabinet.facing !== "none") {
      context.fillStyle = palette.edge;
      if (cabinet.facing === "up") {
        context.fillRect(x + 1, cabinetY + 1, boxWidth - 2, 4);
      } else if (cabinet.facing === "down") {
        context.fillRect(x + 1, cabinetY + cabinetHeight - 5, boxWidth - 2, 4);
      } else if (cabinet.facing === "left") {
        context.fillRect(x + 1, cabinetY + 1, 4, cabinetHeight - 2);
      } else {
        context.fillRect(x + boxWidth - 5, cabinetY + 1, 4, cabinetHeight - 2);
      }
    }

    const text = labels[cabinet.key]?.trim();
    if (!text || cabinet.facing === "none") return;
    context.fillStyle = palette.text;

    if (cabinet.facing === "up" || cabinet.facing === "down") {
      const neighbor = rowTracks[cabinet.facing === "up" ? cabinet.row - 1 : cabinet.row + 1];
      const labelHeight =
        (neighbor ? neighbor.size * 0.46 : PAD_BOTTOM - 8) + boxHeight / 2;
      let labelX = x;
      let labelWidth = boxWidth;
      if (cabinet.facing === "down" && cabinet.column === 1) {
        labelX += 40;
        labelWidth -= 40;
      } else if (cabinet.facing === "down" && cabinet.column === 9) {
        labelWidth -= 40;
      }
      const labelY =
        cabinet.facing === "up"
          ? y - 3 - (labelHeight - boxHeight / 2)
          : y + boxHeight / 2 + 3;
      drawHorizontalLabel(context, text, labelX, labelY, labelWidth, labelHeight);
      return;
    }

    const neighbor =
      columnTracks[cabinet.facing === "left" ? cabinet.column - 1 : cabinet.column + 1];
    const labelWidth = neighbor ? Math.min(36, neighbor.size * 0.45) : 32;
    const labelX = cabinet.facing === "left" ? x - 3 - labelWidth : x + boxWidth + 3;
    drawVerticalLabel(
      context,
      text,
      labelX,
      y,
      labelWidth,
      boxHeight,
      cabinet.facing === "right"
    );
  });

  return canvas.toDataURL("image/png");
}

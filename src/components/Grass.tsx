import type { GrassCell } from "@/lib/progress";

const LEVEL_BG = [
  "var(--grass-0)",
  "var(--grass-1)",
  "var(--grass-2)",
  "var(--grass-3)",
  "var(--grass-4)",
];

function label(cell: GrassCell) {
  const [, m, d] = cell.day.split("-").map(Number);
  return cell.sets ? `${m}월 ${d}일 · ${cell.sets}회 학습` : `${m}월 ${d}일 · 쉬었어요`;
}

export function Grass({ columns, highlight }: { columns: GrassCell[][]; highlight?: string }) {
  return (
    <div
      className="grid gap-[3px]"
      style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
      role="img"
      aria-label="최근 학습 기록"
    >
      {columns.map((col, i) => (
        <div key={i} className="grid grid-rows-7 gap-[3px]">
          {col.map((cell) => (
            <div
              key={cell.day}
              title={cell.future ? undefined : label(cell)}
              className={`aspect-square rounded-[3px] ${cell.day === highlight ? "animate-pop" : ""}`}
              style={{
                background: cell.future ? "transparent" : LEVEL_BG[cell.level],
                outline: cell.day === highlight ? "1.5px solid var(--ink)" : undefined,
                outlineOffset: 1,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 이번 주 7칸을 가로로. 결과 화면에서 오늘 칸이 채워지는 순간을 보여 준다. */
export function WeekStrip({ cells, today }: { cells: GrassCell[]; today: string }) {
  return (
    <div className="grid grid-cols-7 gap-2">
      {cells.map((cell, i) => (
        <div key={cell.day} className="flex flex-col items-center gap-1.5">
          <div
            className={`aspect-square w-full rounded-lg ${cell.day === today ? "animate-pop" : ""}`}
            style={{
              background: cell.future ? "transparent" : LEVEL_BG[cell.level],
              border: cell.future ? "1.5px dashed var(--line)" : undefined,
            }}
          />
          <span className={`text-[11px] ${cell.day === today ? "font-semibold text-ink" : "text-muted"}`}>
            {WEEKDAYS[i]}
          </span>
        </div>
      ))}
    </div>
  );
}

export function GrassLegend() {
  return (
    <div className="flex items-center gap-1 text-[11px] text-muted">
      <span className="mr-0.5">적게</span>
      {LEVEL_BG.map((bg) => (
        <span key={bg} className="size-[10px] rounded-[2px]" style={{ background: bg }} />
      ))}
      <span className="ml-0.5">많이</span>
    </div>
  );
}

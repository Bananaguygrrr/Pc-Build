"use client";

import { useCallback, useState, type PointerEvent } from "react";
import type { PartHistory } from "@/domain/types";
import { part as t } from "@/i18n/de/part";
import { formatChf, formatDay } from "@/i18n/format";
import { segments, ticks, windowDays } from "./chart-scale";

const HEIGHT = 240;
const PAD = { top: 8, right: 8, bottom: 24, left: 56 };
const RANGES = [30, 90] as const;
/** Halbe Breite des Schiebergriffs, damit er unter der Linie im Diagramm steht. */
const THUMB = 8;
const francs = new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 });

export function PriceChart({ history }: { history: PartHistory }) {
  const [range, setRange] = useState<(typeof RANGES)[number]>(90);
  /** Gewählter Tag im Fenster, `null` = der letzte. */
  const [selected, setSelected] = useState<number | null>(null);
  const [width, setWidth] = useState(320);
  const measure = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => entry && setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const days = windowDays(history.days, range);
  const lines = segments(days);
  const priced = lines.flat();
  const stats = range === 30 ? history.stats30 : history.stats90;

  const values = priced.map((day) => day.totalRappen);
  const axis = ticks(Math.min(...values), Math.max(...values));
  const low = axis[0] ?? 0;
  const high = axis.at(-1) ?? 1;
  const x = (index: number) => PAD.left + (index / (range - 1)) * (width - PAD.left - PAD.right);
  const y = (rappen: number) => PAD.top + (1 - (rappen - low) / (high - low || 1)) * (HEIGHT - PAD.top - PAD.bottom);
  const index = selected ?? range - 1;
  const shown = days[index];
  const value = shown?.totalRappen == null ? t.noData : formatChf(shown.totalRappen);

  function point(event: PointerEvent<SVGSVGElement>) {
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const day = Math.round(((offset - PAD.left) / (width - PAD.left - PAD.right)) * (range - 1));
    setSelected(Math.min(range - 1, Math.max(0, day)));
  }

  return (
    <section aria-labelledby="history-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="history-title" className="text-lg font-medium">
          {t.history}
        </h2>
        <div role="group" aria-label={t.range} className="flex gap-1">
          {RANGES.map((days) => (
            <button
              key={days}
              type="button"
              aria-pressed={range === days}
              className="btn aria-pressed:border-accent aria-pressed:bg-raised"
              onClick={() => {
                setRange(days);
                setSelected(null);
              }}
            >
              {t.days(days)}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-1 text-sm text-ink-2">{t.historyScope}</p>
      {history.simulated && <p className="text-sm text-fair">{t.simulated}</p>}

      {priced.length === 0 || !stats ? (
        <p className="mt-4 rounded-panel border border-line p-4 text-sm text-ink-2">{t.noHistory}</p>
      ) : (
        <>
          <p className="mt-3 min-h-5 text-sm">
            {shown && (
              <>
                <span className="text-ink-3">{formatDay(shown.day)}: </span>
                <span className="font-medium">{value}</span>
              </>
            )}
          </p>
          <div ref={measure}>
            <svg
              width={width}
              height={HEIGHT}
              role="img"
              aria-label={t.chartLabel(range)}
              aria-describedby="history-summary"
              className="block max-w-full touch-pan-y"
              onPointerMove={point}
              onPointerDown={point}
            >
              {axis.map((value) => (
                <g key={value}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={y(value)} y2={y(value)} className="stroke-line" />
                  <text x={PAD.left - 8} y={y(value) + 4} textAnchor="end" className="fill-ink-3 font-mono text-xs">
                    {francs.format(value / 100)}
                  </text>
                </g>
              ))}
              {[0, Math.round((range - 1) / 2), range - 1].map((index, i) => (
                <text
                  key={index}
                  x={x(index)}
                  y={HEIGHT - 4}
                  textAnchor={(["start", "middle", "end"] as const)[i]}
                  className="fill-ink-3 font-mono text-xs"
                >
                  {formatDay(days[index]!.day).slice(0, 6)}
                </text>
              ))}
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(stats.median)}
                y2={y(stats.median)}
                className="stroke-ink-3"
                strokeDasharray="4 4"
              />
              {lines.map((line) =>
                line.length === 1 ? (
                  <circle key={line[0]!.day} cx={x(line[0]!.index)} cy={y(line[0]!.totalRappen)} r={2} className="fill-accent" />
                ) : (
                  <polyline
                    key={line[0]!.day}
                    points={line.map((day) => `${x(day.index)},${y(day.totalRappen)}`).join(" ")}
                    fill="none"
                    strokeWidth={2}
                    strokeLinejoin="round"
                    className="stroke-accent"
                  />
                ),
              )}
              {shown && (
                <g>
                  <line x1={x(shown.index)} x2={x(shown.index)} y1={PAD.top} y2={HEIGHT - PAD.bottom} className="stroke-ink-3" />
                  {shown.totalRappen !== null && (
                    <circle cx={x(shown.index)} cy={y(shown.totalRappen)} r={4} strokeWidth={2} className="fill-accent stroke-bg" />
                  )}
                </g>
              )}
            </svg>
            <input
              type="range"
              min={0}
              max={range - 1}
              value={index}
              onChange={(event) => setSelected(Number(event.target.value))}
              aria-label={t.chooseDay}
              aria-valuetext={shown && t.dayValue(formatDay(shown.day), value)}
              className="block h-11 cursor-pointer accent-accent"
              style={{ marginLeft: PAD.left - THUMB, width: `calc(100% - ${PAD.left + PAD.right - 2 * THUMB}px)` }}
            />
          </div>
          <p id="history-summary" className="sr-only">
            {t.chartSummary(
              formatDay(priced[0]!.day),
              formatDay(priced.at(-1)!.day),
              formatChf(stats.min),
              formatChf(stats.max),
              formatChf(priced.at(-1)!.totalRappen),
            )}
          </p>

          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-3 sm:grid-cols-4">
            {(
              [
                [t.average, stats.average],
                [t.median, stats.median],
                [t.min, stats.min],
                [t.max, stats.max],
              ] as const
            ).map(([label, value]) => (
              <div key={label}>
                <dt className="flex items-center gap-2 text-sm text-ink-3">
                  {label === t.median && <span aria-hidden className="w-4 border-t border-dashed border-ink-3" />}
                  {label}
                </dt>
                <dd className="font-medium">{formatChf(Math.round(value))}</dd>
              </div>
            ))}
          </dl>

          <details className="mt-2">
            <summary className="flex min-h-11 items-center text-sm text-ink-2">{t.dataTable}</summary>
            <div tabIndex={0} role="region" aria-label={t.dataTable} className="max-h-64 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-ink-3">
                  <tr>
                    <th scope="col" className="py-1 font-normal">
                      {t.day}
                    </th>
                    <th scope="col" className="py-1 text-right font-normal">
                      {t.price}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {days.toReversed().map((day) => (
                    <tr key={day.day} className="border-t border-line">
                      <th scope="row" className="py-1 text-left font-normal">
                        {formatDay(day.day)}
                      </th>
                      <td className="py-1 text-right">
                        {day.totalRappen === null ? t.noData : formatChf(day.totalRappen)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}

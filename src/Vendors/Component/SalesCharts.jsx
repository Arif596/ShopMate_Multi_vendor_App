import { useMemo, useRef, useState } from "react";

/*
  Small dependency-free charts for the vendor analytics page.
  Single-series, one hue (the theme's primary), recessive grid, hover tooltips.
*/

const niceMax = (v) => {
  if (v <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / exp;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * exp;
};

const compact = (n) =>
  n < 10 && n % 1 !== 0
    ? n.toFixed(1)
    : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}k` : `${Math.round(n)}`;

// sits beside the hovered point (right of it, or left near the edge) so it never hides it
const Tooltip = ({ x, title, lines, width }) => {
  const flip = x > width - 170;
  return (
    <div
      className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-xl"
      style={{ left: flip ? x - 12 : x + 12, transform: flip ? "translateX(-100%)" : undefined }}
    >
      <p className="font-semibold text-foreground">{title}</p>
      {lines.map((l) => (
        <p key={l} className="text-muted-foreground">
          {l}
        </p>
      ))}
    </div>
  );
};

/* ---------- shared frame: y gridlines + x labels ---------- */
const H = 220; // plot height in px
const PAD_L = 44; // room for y labels

const useFrame = (values) => {
  const max = niceMax(Math.max(...values, 0));
  const ticks = [0, max / 2, max];
  return { max, ticks };
};

const XLabels = ({ labels }) => {
  if (!labels.length) return null;
  const idx = labels.length <= 8
    ? labels.map((_, i) => i)
    : [0, Math.floor((labels.length - 1) / 2), labels.length - 1];
  return (
    <div className="relative mt-2 h-4 text-[11px] text-muted-foreground" style={{ marginLeft: PAD_L }}>
      {idx.map((i) => (
        <span
          key={i}
          className="absolute -translate-x-1/2 whitespace-nowrap"
          style={{ left: `${((i + 0.5) / labels.length) * 100}%` }}
        >
          {labels[i]}
        </span>
      ))}
    </div>
  );
};

const Grid = ({ ticks, max, format }) => (
  <>
    {ticks.map((t) => (
      <div
        key={t}
        className="absolute left-0 right-0 flex items-center"
        style={{ bottom: `${(t / max) * 100}%`, transform: "translateY(50%)" }}
      >
        <span className="w-[40px] pr-2 text-right text-[11px] text-muted-foreground">{format(t)}</span>
        <div className={`h-px flex-1 ${t === 0 ? "bg-border" : "bg-border/50"}`} />
      </div>
    ))}
  </>
);

/* ---------- Area / line chart (revenue over time) ---------- */
export const AreaTrend = ({ data, labels, format, tooltip }) => {
  const ref = useRef(null);
  const [hover, setHover] = useState(null);
  const [w, setW] = useState(600);
  const values = data.map((d) => d.value);
  const { max, ticks } = useFrame(values);
  const n = data.length;

  const points = useMemo(
    () =>
      values.map((v, i) => [n === 1 ? 50 : ((i + 0.5) / n) * 100, 100 - (v / max) * 100]),
    [values, max, n],
  );
  const line = points.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  const area = `${line} L${points[n - 1]?.[0] ?? 0},100 L${points[0]?.[0] ?? 0},100 Z`;

  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    setW(r.width);
    const i = Math.floor(((e.clientX - r.left) / r.width) * n);
    setHover(Math.min(Math.max(i, 0), n - 1));
  };

  return (
    <div>
      <div className="relative" style={{ height: H }}>
        <Grid ticks={ticks} max={max} format={compact} />
        <div
          ref={ref}
          className="absolute bottom-0 right-0 top-0 text-primary"
          style={{ left: PAD_L }}
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible">
            <defs>
              <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={area} fill="url(#areaFill)" />
            <path
              d={line}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {hover !== null && (
              <line
                x1={points[hover][0]}
                x2={points[hover][0]}
                y1="0"
                y2="100"
                stroke="currentColor"
                strokeOpacity="0.35"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
          {hover !== null && (
            <>
              <span
                className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-card bg-primary"
                style={{ left: `${points[hover][0]}%`, bottom: `${100 - points[hover][1]}%` }}
              />
              <Tooltip
                x={(points[hover][0] / 100) * w}
                width={w}
                title={labels[hover]}
                lines={tooltip(data[hover])}
              />
            </>
          )}
        </div>
      </div>
      <XLabels labels={labels} />
      <span className="sr-only">{`Values: ${data.map((d, i) => `${labels[i]} ${format(d.value)}`).join(", ")}`}</span>
    </div>
  );
};

/* ---------- Column chart (orders per period) ---------- */
export const ColumnTrend = ({ data, labels, tooltip }) => {
  const ref = useRef(null);
  const [hover, setHover] = useState(null);
  const [w, setW] = useState(600);
  const values = data.map((d) => d.value);
  const { max, ticks } = useFrame(values);
  const n = data.length;

  return (
    <div>
      <div className="relative" style={{ height: H }}>
        <Grid ticks={ticks} max={max} format={compact} />
        <div
          ref={ref}
          className="absolute bottom-0 right-0 top-0 flex items-end gap-[2px]"
          style={{ left: PAD_L }}
          onMouseLeave={() => setHover(null)}
        >
          {data.map((d, i) => (
            <div
              key={i}
              className="flex h-full flex-1 items-end justify-center"
              onMouseEnter={() => {
                setW(ref.current.getBoundingClientRect().width);
                setHover(i);
              }}
            >
              <div
                className={`w-full max-w-[28px] rounded-t transition-colors ${
                  hover === i ? "bg-primary" : "bg-primary/60"
                }`}
                style={{ height: d.value > 0 ? `${Math.max((d.value / max) * 100, 2)}%` : 0 }}
              />
            </div>
          ))}
          {hover !== null && (
            <Tooltip
              x={((hover + 0.5) / n) * w}
              width={w}
              title={labels[hover]}
              lines={tooltip(data[hover])}
            />
          )}
        </div>
      </div>
      <XLabels labels={labels} />
    </div>
  );
};

/* ---------- Horizontal bars (revenue by category) ---------- */
export const BarList = ({ items, format }) => {
  const max = Math.max(...items.map((i) => i.value), 1);
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  return (
    <ul className="space-y-3">
      {items.map((it) => (
        <li key={it.label}>
          <div className="mb-1 flex justify-between gap-2 text-sm">
            <span className="truncate text-foreground">{it.label}</span>
            <span className="shrink-0 text-muted-foreground">
              <span className="font-medium text-foreground">{format(it.value)}</span> ·{" "}
              {Math.round((it.value / total) * 100)}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.max((it.value / max) * 100, 2)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
};
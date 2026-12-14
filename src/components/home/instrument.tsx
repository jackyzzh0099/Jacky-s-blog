import { formatDateISO, formatDateUpper } from "@/lib/utils";
import { getTranslations } from "@/lib/i18n/server";

const ticks = Array.from({ length: 72 }, (_, i) => i);
const nodes = Array.from({ length: 8 }, (_, i) => i);
const sweepSeconds = 20;
// The bright edge of the conic gradient is 50° clockwise from twelve o'clock.
const sweepStart = 50;
const signals = [
  [353, 167], [401, 143], [419, 226], [444, 312], [381, 356], [310, 444],
  [227, 397], [133, 363], [109, 273], [158, 158], [219, 94],
];
const arcs = [
  { radius: 218, start: -78, length: 48, opacity: 0.68 },
  { radius: 218, start: 19, length: 28, opacity: 0.5 },
  { radius: 218, start: 88, length: 71, opacity: 0.7 },
  { radius: 218, start: 172, length: 33, opacity: 0.55 },
  { radius: 218, start: 228, length: 36, opacity: 0.48 },
  { radius: 176, start: -48, length: 88, opacity: 0.72 },
  { radius: 176, start: 130, length: 26, opacity: 0.46 },
];

export async function Instrument({
  articles,
  projects,
  lastUpdated,
  fields,
}: {
  articles: number;
  projects: number;
  lastUpdated: string | null;
  fields: { id: string; label: string; value: number }[];
}) {
  const t = await getTranslations();
  const maxCount = Math.max(1, ...fields.map(({ value }) => value));

  return (
    <figure className="home-instrument" data-grid-dim>
      <div className="home-instrument-readout">
        <span className="flex items-center gap-2 text-fg">
          <span className="h-1.5 w-1.5 shrink-0 bg-accent" aria-hidden="true" />
          {t("SYS.01 / INDEX")}
        </span>
        {lastUpdated && <time dateTime={formatDateISO(lastUpdated)}>{formatDateUpper(lastUpdated, t.language)}</time>}
      </div>

      <div className="home-instrument-plot">
        <div className="home-instrument-dial">
          <div className="home-instrument-beam" style={{ animationDuration: `${sweepSeconds}s` }} aria-hidden="true" />
          <InstrumentDial scanning />
        </div>

        {fields.length > 0 && (
          <div className="home-instrument-chart">
            <span>{t("Articles / field")}</span>
            <div className="home-instrument-bars">
              {fields.map(({ id, label, value }) => (
                <span
                  key={id}
                  title={label + " · " + value}
                  aria-hidden="true"
                  style={{
                    height: `max(1px, ${(value / maxCount) * 100}%)`,
                    opacity: value ? 0.42 + (value / maxCount) * 0.58 : 0.3,
                  }}
                />
              ))}
            </div>
            <span className="sr-only">
              {fields.map(({ label, value }) => label + " " + value).join(", ")}
            </span>
          </div>
        )}
      </div>

      <figcaption className="home-instrument-readout">
        <span>{t("Fields")} · {String(fields.length).padStart(2, "0")}</span>
        <span className="text-fg">
          {String(articles).padStart(2, "0")} {t("ART ·")} {String(projects).padStart(2, "0")} {t("PRJ")}
        </span>
      </figcaption>
    </figure>
  );
}

export function InstrumentDial({ scanning = false }: { scanning?: boolean }) {
  return (
    <svg
      viewBox="0 0 520 520"
      className="relative block h-auto w-full text-muted"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="home-dial-arc" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgb(var(--accent))" stopOpacity="0" />
          <stop offset="55%" stopColor="rgb(var(--accent))" stopOpacity="0.9" />
          <stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id="home-dial-blade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgb(var(--accent))" stopOpacity="0.54" />
          <stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* crosshair */}
      <g stroke="currentColor" strokeOpacity="0.22">
        <line x1="260" y1="18" x2="260" y2="150" strokeDasharray="2 6" />
        <line x1="260" y1="370" x2="260" y2="502" strokeDasharray="2 6" />
        <line x1="18" y1="260" x2="150" y2="260" strokeDasharray="2 6" />
        <line x1="370" y1="260" x2="502" y2="260" strokeDasharray="2 6" />
      </g>

      <circle cx="260" cy="260" r="244" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeDasharray="1 7" />
      <circle cx="260" cy="260" r="196" fill="none" stroke="currentColor" strokeOpacity="0.22" />
      <circle cx="260" cy="260" r="161" fill="none" stroke="currentColor" strokeOpacity="0.13" strokeDasharray="2 6" />

      {/* rotating tick ring */}
      <g className="animate-orbit" style={{ transformOrigin: "260px 260px" }}>
        {ticks.map((i) => {
          const angle = (i / ticks.length) * Math.PI * 2;
          const long = i % 6 === 0;
          const r1 = long ? 206 : 214;
          const r2 = 226;
          return (
            <line
              key={i}
              x1={260 + Math.cos(angle) * r1}
              y1={260 + Math.sin(angle) * r1}
              x2={260 + Math.cos(angle) * r2}
              y2={260 + Math.sin(angle) * r2}
              stroke="currentColor"
              strokeOpacity={long ? 0.62 : 0.3}
              strokeWidth={long ? 1.3 : 1}
            />
          );
        })}
        {!scanning && <path
          d="M260 42 A218 218 0 0 1 412 108"
          fill="none"
          stroke="url(#home-dial-arc)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />}
        {!scanning && <rect x="256" y="34" width="8" height="8" fill="rgb(var(--accent))" fillOpacity="0.85" />}
      </g>

      {/* accent arc */}
      {!scanning && <circle
        cx="260"
        cy="260"
        r="176"
        fill="none"
        stroke="rgb(var(--accent))"
        strokeOpacity="0.85"
        strokeWidth="1.3"
        strokeDasharray="118 990"
        transform="rotate(-58 260 260)"
      />}

      {scanning && (
        <g className="home-instrument-arcs" style={{ transformOrigin: "260px 260px" }}>
          {arcs.map(({ radius, start, length, opacity }) => (
            <circle
              key={start}
              cx="260"
              cy="260"
              r={radius}
              fill="none"
              stroke="rgb(var(--accent))"
              strokeOpacity={opacity}
              strokeWidth="1.55"
              strokeLinecap="round"
              strokeDasharray={`${length} ${2 * Math.PI * radius}`}
              transform={`rotate(${start} 260 260)`}
            />
          ))}
        </g>
      )}

      {/* nodes on inner ring */}
      <circle cx="260" cy="260" r="131" fill="none" stroke="currentColor" strokeOpacity="0.18" />
      {nodes.map((i) => {
        const angle = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
        const x = 260 + Math.cos(angle) * 131;
        const y = 260 + Math.sin(angle) * 131;
        const accent = i === 1 && !scanning;
        return (
          <g key={i}>
            <circle
              cx={x}
              cy={y}
              r={accent ? 4 : 2.4}
              fill={accent ? "rgb(var(--accent))" : "currentColor"}
              fillOpacity={accent ? 1 : 0.45}
            />
            {accent && (
              <circle
                cx={x}
                cy={y}
                r="9"
                fill="none"
                stroke="rgb(var(--accent))"
                strokeOpacity="0.28"
                className="animate-pulse-soft"
              />
            )}
          </g>
        );
      })}

      {scanning ? (
        <g>
          {signals.map(([x, y]) => {
            const bearing = Math.atan2(x - 260, 260 - y) * 180 / Math.PI;
            const passAt = (bearing - sweepStart + 720) % 360 / 360 * sweepSeconds;

            return (
              <g key={x}>
                <circle cx={x} cy={y} r="1.8" fill="currentColor" fillOpacity="0.48" />
                <g
                  className="home-instrument-signal"
                  style={{ animationDelay: `${passAt - sweepSeconds}s`, animationDuration: `${sweepSeconds}s` }}
                >
                  <circle cx={x} cy={y} r="6" fill="none" stroke="rgb(var(--accent))" strokeOpacity="0.38" />
                  <circle cx={x} cy={y} r="2.65" fill="rgb(var(--accent))" />
                </g>
              </g>
            );
          })}
        </g>
      ) : (
        <path d="M260 260 L392 176 A152 152 0 0 1 404 200 Z" fill="url(#home-dial-blade)" />
      )}

      {/* centre */}
      <circle cx="260" cy="260" r="52" fill="none" stroke="currentColor" strokeOpacity="0.28" />
      <circle cx="260" cy="260" r="2.4" fill="rgb(var(--accent))" />
      <g stroke="currentColor" strokeOpacity="0.45" strokeWidth="1">
        <line x1="260" y1="216" x2="260" y2="228" />
        <line x1="260" y1="292" x2="260" y2="304" />
        <line x1="216" y1="260" x2="228" y2="260" />
        <line x1="292" y1="260" x2="304" y2="260" />
      </g>
    </svg>
  );
}

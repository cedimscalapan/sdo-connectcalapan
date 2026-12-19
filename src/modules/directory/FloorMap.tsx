import { useApp } from "@/lib/store";
import type { Office } from "@/lib/types";

const W = 400;
const H = 260;

/** One floor as an SVG plan. Every office is a button you can click or tab to. */
export function FloorMap({
  floor,
  selected,
  onSelect,
}: {
  floor: 1 | 2;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const { s, t } = useApp();
  const offices = s.offices.filter((o) => o.floor === floor);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full rounded-2xl border-2 border-border bg-card"
      role="group"
      aria-label={t("Map of floor {n}", { n: floor })}
    >
      <rect
        x="2"
        y="2"
        width={W - 4}
        height={H - 4}
        rx="10"
        className="fill-muted stroke-foreground"
        strokeWidth="2"
      />
      {/* corridor */}
      <rect x="10" y="108" width={W - 20} height="44" className="fill-card" />
      <text
        x={W / 2}
        y="135"
        textAnchor="middle"
        className="fill-muted-foreground text-[11px] font-bold"
      >
        {t("Corridor")}
      </text>
      {/* centre block: entrance and front desk, or the landing */}
      <rect
        x="140"
        y="155"
        width="120"
        height="95"
        rx="6"
        className="fill-secondary stroke-border"
        strokeWidth="2"
      />
      <text
        x="200"
        y="198"
        textAnchor="middle"
        className="fill-secondary-foreground text-[12px] font-bold"
      >
        {floor === 1 ? t("Front Desk") : t("Stairs landing")}
      </text>
      <text x="200" y="216" textAnchor="middle" className="fill-secondary-foreground text-[10px]">
        {floor === 1 ? t("Main entrance ▼") : t("Stairs ▲ from Floor 1")}
      </text>
      {floor === 1 && (
        <text x="262" y="246" className="fill-muted-foreground text-[9px]">
          {t("Stairs ▲")}
        </text>
      )}
      {offices.map((o) => (
        <OfficeShape key={o.id} office={o} active={selected === o.id} onSelect={onSelect} />
      ))}
    </svg>
  );
}

function OfficeShape({
  office,
  active,
  onSelect,
}: {
  office: Office;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  const { t } = useApp();
  const { x, y, w, h } = office.map;
  const words = office.name.split(" ");
  const lines =
    words.length > 1
      ? [
          words.slice(0, Math.ceil(words.length / 2)).join(" "),
          words.slice(Math.ceil(words.length / 2)).join(" "),
        ]
      : [office.name];
  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={active}
      aria-label={t("{office}, Room {room}", { office: office.name, room: office.room })}
      onClick={() => onSelect(office.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(office.id);
        }
      }}
      className="group cursor-pointer focus:outline-hidden"
    >
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="6"
        strokeWidth={active ? 4 : 2}
        className={`${active ? "fill-accent stroke-accent-foreground" : "fill-card stroke-primary group-hover:fill-secondary"} group-focus-visible:stroke-ring group-focus-visible:[stroke-width:5]`}
      />
      {lines.map((line, i) => (
        <text
          key={line}
          x={x + w / 2}
          y={y + h / 2 - (lines.length - 1) * 7 + i * 14}
          textAnchor="middle"
          className={`pointer-events-none text-[12px] font-bold ${active ? "fill-accent-foreground" : "fill-foreground"}`}
        >
          {line}
        </text>
      ))}
      <text
        x={x + w / 2}
        y={y + h - 8}
        textAnchor="middle"
        className={`pointer-events-none text-[10px] ${active ? "fill-accent-foreground" : "fill-muted-foreground"}`}
      >
        {t("Room {room}", { room: office.room })}
      </text>
    </g>
  );
}

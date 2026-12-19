import { Link, type LinkProps } from "@tanstack/react-router";
import {
  CalendarPlus,
  FileSearch,
  Handshake,
  MapPinned,
  MessageSquareHeart,
  QrCode,
  type LucideIcon,
} from "lucide-react";

import { ROLE_LABEL, useApp } from "@/lib/store";
import { MENUS } from "@/modules/shared/AppShell";

interface Tile {
  to: NonNullable<LinkProps["to"]>;
  label: string;
  text: string;
  icon: LucideIcon;
}

const PUBLIC_TILES: Tile[] = [
  { to: "/book", label: "Book", text: "Pick an office, a day and a time", icon: CalendarPlus },
  { to: "/check-in", label: "Check in", text: "Show your code at the entrance", icon: QrCode },
  {
    to: "/documents",
    label: "Track document",
    text: "See where your document is",
    icon: FileSearch,
  },
  { to: "/directory", label: "Find an office", text: "Map, hours and directions", icon: MapPinned },
];

function BigTile({ tile, accent }: { tile: Tile; accent: boolean }) {
  const { t } = useApp();
  return (
    <Link
      to={tile.to}
      className={`flex min-h-36 flex-col justify-between gap-3 rounded-2xl border-2 p-4 shadow-card transition-transform hover:-translate-y-0.5 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring ${
        accent
          ? "border-accent-foreground bg-accent text-accent-foreground"
          : "border-primary bg-card text-foreground"
      }`}
    >
      <tile.icon className={accent ? "size-10" : "size-10 text-primary"} aria-hidden />
      <span>
        <span className="block text-xl font-bold leading-tight">{t(tile.label)}</span>
        <span className="mt-0.5 block text-sm">{t(tile.text)}</span>
      </span>
    </Link>
  );
}

export function HomeScreen() {
  const { t, session, me } = useApp();
  const isPublic = session.role === "public";
  const tiles: Tile[] = isPublic
    ? PUBLIC_TILES
    : MENUS[session.role].map((item) => ({
        to: item.to,
        label: item.label,
        text: "Open",
        icon: item.icon,
      }));

  return (
    <div>
      <h1 className="text-3xl font-bold leading-tight">
        {isPublic
          ? me
            ? t("Welcome back, {name}", { name: me.name.split(" ")[0] ?? me.name })
            : t("How can we help you today?")
          : t(ROLE_LABEL[session.role])}
      </h1>
      <p className="mt-1 text-base text-muted-foreground">
        {isPublic
          ? t("No account needed. Choose what you want to do.")
          : t("Your work screens are below.")}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4">
        {tiles.map((tile, i) => (
          <BigTile key={tile.label} tile={tile} accent={i === 0} />
        ))}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link
          to="/survey"
          className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-border bg-card px-4 text-base font-bold text-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
        >
          <MessageSquareHeart className="size-6" aria-hidden /> {t("Answer the survey")}
        </Link>
        <Link
          to="/partners"
          className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-border bg-card px-4 text-base font-bold text-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
        >
          <Handshake className="size-6" aria-hidden /> {t("Partners")}
        </Link>
      </div>
    </div>
  );
}

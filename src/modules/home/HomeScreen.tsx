import { Link, type LinkProps } from "@tanstack/react-router";
import {
  ArrowUpRight,
  CalendarPlus,
  Clock3,
  Building2,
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
      className={`group flex min-h-44 flex-col justify-between gap-5 rounded-2xl border p-5 transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-48 sm:p-6 ${
        accent
          ? "border-primary bg-primary text-primary-foreground shadow-card hover:bg-primary/95"
          : "border-border bg-card text-foreground shadow-card hover:border-primary/40 hover:bg-secondary/30"
      }`}
    >
      <span className="flex items-start justify-between gap-2">
        <span
          className={`flex size-11 items-center justify-center rounded-xl ${accent ? "bg-primary-foreground/15" : "bg-secondary text-primary"}`}
        >
          <tile.icon className="size-6" aria-hidden />
        </span>
        <ArrowUpRight
          className={`size-5 ${accent ? "text-primary-foreground/70" : "text-muted-foreground"}`}
          aria-hidden
        />
      </span>
      <span>
        <span className="block text-lg font-bold leading-tight sm:text-xl">{t(tile.label)}</span>
        <span
          className={`mt-2 block text-sm leading-relaxed ${accent ? "text-primary-foreground/85" : "text-muted-foreground"}`}
        >
          {t(tile.text)}
        </span>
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
      <section className="relative overflow-hidden rounded-3xl border border-border bg-secondary/60 px-5 py-7 sm:px-8 sm:py-9">
        <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary">
          <Building2 className="size-4" aria-hidden /> {t("SDO Calapan · Online services")}
        </p>
        <h1 className="max-w-xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          {isPublic
            ? me
              ? t("Welcome back, {name}", { name: me.name.split(" ")[0] ?? me.name })
              : t("How can we help you today?")
            : t(ROLE_LABEL[session.role])}
        </h1>
        <p className="mt-1 text-base text-muted-foreground">
          {isPublic ? t("Choose a service to get started.") : t("Your work screens are below.")}
        </p>

        <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
          <Clock3 className="size-4" aria-hidden />{" "}
          {t("Plan your visit. Keep your reference. Get help when you need it.")}
        </div>
      </section>

      <div className="mb-4 mt-7 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">
          {t(isPublic ? "What would you like to do?" : "Your workspace")}
        </h2>
        <span className="text-xs text-muted-foreground">{t("Select a service")}</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {tiles.map((tile, i) => (
          <BigTile key={tile.label} tile={tile} accent={i === 0} />
        ))}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link
          to="/survey"
          className="flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-semibold text-primary hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
        >
          <MessageSquareHeart className="size-5" aria-hidden /> {t("Answer the survey")}
        </Link>
        <Link
          to="/partners"
          className="flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-semibold text-primary hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
        >
          <Handshake className="size-5" aria-hidden /> {t("Partners")}
        </Link>
      </div>
    </div>
  );
}

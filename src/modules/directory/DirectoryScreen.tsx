import { Link } from "@tanstack/react-router";
import { Accessibility, CalendarPlus, MapPinned, Search, SearchX } from "lucide-react";
import { useState } from "react";

import { officeOf } from "@/lib/actions";
import { fmtClock } from "@/lib/dates";
import { directions, searchByNeed } from "@/lib/directions";
import { flags } from "@/lib/flags";
import { useApp } from "@/lib/store";
import { Switch } from "@/components/ui/switch";
import { BigButton, EmptyState, PageHeader, Panel, TextInput } from "@/modules/shared/ui";

import { FloorMap } from "./FloorMap";

export function DirectoryScreen({ presetOffice }: { presetOffice: string | undefined }) {
  const { s, t, lang, sync } = useApp();
  const preset = presetOffice ? officeOf(s, presetOffice) : undefined;
  const [selected, setSelected] = useState<string | null>(preset?.id ?? null);
  const [floor, setFloor] = useState<1 | 2>(preset?.floor ?? 1);
  const [query, setQuery] = useState("");
  const [accessible, setAccessible] = useState(false);
  const office = selected ? officeOf(s, selected) : undefined;
  const hits = searchByNeed(s.offices, query);

  function pick(id: string) {
    const o = officeOf(s, id);
    if (!o) return;
    setSelected(id);
    setFloor(o.floor);
    requestAnimationFrame(() => document.getElementById("office-details")?.focus());
  }

  return (
    <div className="grid gap-4">
      <PageHeader
        back={Boolean(sync.snapshot?.email)}
        title={t("Find an office")}
        subtitle={t("Search by what you need, or tap an office on the map.")}
      />

      <div>
        <label htmlFor="need" className="mb-1.5 block text-base font-bold">
          {t("What do you need?")}
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-3.5 size-5 text-muted-foreground"
            aria-hidden
          />
          <TextInput
            id="need"
            className="pl-10"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Where do I request a service record?")}
          />
        </div>
      </div>

      {!query.trim() && (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {s.offices.map((o) => (
            <button
              key={o.id}
              aria-pressed={o.id === selected}
              onClick={() => pick(o.id)}
              className="flex items-center justify-between rounded-xl border bg-card px-4 py-3 text-left text-sm font-semibold hover:border-primary aria-pressed:border-primary aria-pressed:bg-secondary"
            >
              {o.name}
              <span className="text-xs text-muted-foreground">
                {t("Floor")} {o.floor}
              </span>
            </button>
          ))}
        </div>
      )}
      {query.trim() !== "" && hits.length === 0 && (
        <EmptyState
          icon={SearchX}
          title={t("We could not match that to an office")}
          text={t('Try a simpler word like "leave", "check" or "email", or ask the Front Desk.')}
        />
      )}
      {hits.length > 0 && (
        <ul className="grid gap-2" aria-live="polite">
          {hits.map((h) => (
            <li key={`${h.office.id}${h.serviceId}`}>
              <button
                type="button"
                onClick={() => pick(h.office.id)}
                className="w-full rounded-2xl border-2 border-border bg-card p-3 text-left focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                <span className="block text-lg font-bold">{h.serviceName}</span>
                <span className="block text-base text-primary">
                  {h.office.name} ·{" "}
                  {h.office.room
                    ? t("Floor {floor}, Room {room}", {
                        floor: h.office.floor,
                        room: h.office.room,
                      })
                    : t("Floor") + " " + h.office.floor}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-2 gap-2" role="group" aria-label={t("Choose a floor")}>
        {([1, 2] as const).map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={floor === n}
            onClick={() => {
              setFloor(n);
              if (office?.floor !== n) setSelected(null);
            }}
            className="min-h-12 rounded-xl border-2 border-border bg-card text-base font-bold focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {n === 1 ? t("Ground floor") : t("2nd floor")}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        {t("Map positions are approximate. Confirm directions at the front desk.")}
      </p>
      <FloorMap floor={floor} selected={selected} onSelect={pick} />

      {!office && <EmptyState icon={MapPinned} title={t("Tap an office to see its details")} />}
      {office && (
        <Panel
          id="office-details"
          tabIndex={-1}
          className="grid gap-3 scroll-mt-24"
          aria-live="polite"
        >
          <div>
            <h2 className="text-2xl font-bold">{office.name}</h2>
            <p className="text-base text-primary">
              {office.room
                ? t("Floor {floor}, Room {room}", { floor: office.floor, room: office.room })
                : t("Floor") + " " + office.floor}
            </p>
          </div>
          <dl className="grid gap-x-4 gap-y-1 text-base sm:grid-cols-[auto_minmax(0,1fr)]">
            <dt className="font-bold">{t("Head")}</dt>
            <dd>{office.head || "—"}</dd>
            <dt className="font-bold">{t("Hours")}</dt>
            <dd>
              {t("Monday to Friday")}, {fmtClock(office.open, lang)} –{" "}
              {fmtClock(office.close, lang)}
            </dd>
            <dt className="font-bold">{t("Contact")}</dt>
            <dd>{[office.phone, office.email].filter(Boolean).join(" · ") || "—"}</dd>
          </dl>
          <div>
            <p className="text-base font-bold">{t("Services and what to bring")}</p>
            <ul className="mt-1 grid gap-1 text-base">
              {office.services.map((x) => (
                <li key={x.id} className="rounded-xl bg-muted p-2">
                  <strong>{x.name}</strong>
                  <br />
                  <span className="text-sm text-muted-foreground">
                    {x.requirements.length ? t("Bring") + ": " + x.requirements.join(", ") : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-base font-bold">{t("How to get there")}</p>
              {flags.accessibleRoutes && (
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-base font-bold">
                  <Accessibility className="size-5" aria-hidden />
                  {t("Accessible route")}
                  <Switch checked={accessible} onCheckedChange={setAccessible} />
                </label>
              )}
            </div>
            <ol className="ml-5 mt-1 list-decimal text-base">
              {directions(office, accessible, t).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
          {sync.snapshot?.role === "public" && (
            <BigButton asChild>
              <Link to="/book" search={{ office: office.id }}>
                <CalendarPlus aria-hidden /> {t("Book a visit here")}
              </Link>
            </BigButton>
          )}
        </Panel>
      )}
    </div>
  );
}

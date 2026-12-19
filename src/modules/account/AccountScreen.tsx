import { Link } from "@tanstack/react-router";
import { Bell, CalendarClock, UserRound } from "lucide-react";
import { useEffect } from "react";

import { markRead, officeName } from "@/lib/actions";
import { fmtClock, fmtDate, fmtDateTime } from "@/lib/dates";
import { useApp } from "@/lib/store";
import { BigButton, EmptyState, PageHeader, Panel, Pill, StatusPill } from "@/modules/shared/ui";

/** Registered users: saved details, history and notifications. */
export function AccountScreen() {
  const { s, t, lang, me, run } = useApp();
  const myId = me?.id;
  useEffect(() => {
    // Opening the page marks notices as read after a short look.
    if (!myId) return;
    const timer = window.setTimeout(() => run((state) => markRead(state, myId)), 3000);
    return () => window.clearTimeout(timer);
  }, [myId, run]);

  if (!me) {
    return (
      <div>
        <PageHeader title={t("My account")} />
        <EmptyState
          icon={UserRound}
          title={t("Accounts are optional")}
          text={t(
            "Guests can book, check in, track and answer surveys. Registered users also get saved details, history and notifications.",
          )}
        >
          <BigButton asChild className="mt-2">
            <Link to="/login">{t("Switch role")}</Link>
          </BigButton>
        </EmptyState>
      </div>
    );
  }

  const notices = s.notifications.filter((n) => n.personId === me.id);
  const appts = s.appointments
    .filter((a) => a.personId === me.id)
    .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  const docs = s.documents.filter((d) => d.personId === me.id);

  return (
    <div className="grid gap-4">
      <PageHeader title={t("My account")} />
      <Panel>
        <h2 className="text-xl font-bold">{t("Saved details")}</h2>
        <p className="text-base">
          {me.name}
          <br />
          {me.phone} · {me.email}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("These fill in forms for you, so you never type them twice.")}
        </p>
      </Panel>

      <Panel>
        <h2 className="mb-2 text-xl font-bold">{t("Notifications")}</h2>
        {notices.length === 0 && <EmptyState icon={Bell} title={t("No notifications yet")} />}
        <ul className="grid gap-2">
          {notices.map((n) => (
            <li
              key={n.id}
              className={`rounded-xl border-2 p-3 text-base ${n.read ? "border-border" : "border-primary bg-secondary"}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <strong>{t(n.title)}</strong>
                <Pill tone={n.channel === "sms" ? "warn" : "info"}>
                  {n.channel === "sms" ? t("Mock SMS") : t("In-app")}
                </Pill>
                {!n.read && <Pill tone="ok">{t("New")}</Pill>}
              </div>
              <p>{n.body}</p>
              <p className="text-sm text-muted-foreground">{fmtDateTime(n.at, lang)}</p>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <h2 className="mb-2 text-xl font-bold">{t("My bookings")}</h2>
        {appts.length === 0 && <EmptyState icon={CalendarClock} title={t("No bookings yet")} />}
        <ul className="grid gap-2">
          {appts.map((a) => {
            const visit = s.visits.find((v) => v.appointmentId === a.id);
            return (
              <li key={a.id}>
                <Link
                  to="/check-in"
                  search={{ ref: a.ref }}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border-2 border-border p-3 text-base focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                >
                  <span className="min-w-0">
                    <strong>{officeName(s, a.officeId)}</strong>
                    <br />
                    {fmtDate(a.date, lang)} · {fmtClock(a.time, lang)} · {a.ref}
                  </span>
                  <StatusPill
                    status={
                      visit
                        ? visit.status
                        : a.status === "pending"
                          ? "pending"
                          : a.status === "declined"
                            ? "declined"
                            : "booked"
                    }
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel>
        <h2 className="mb-2 text-xl font-bold">{t("My documents")}</h2>
        <ul className="grid gap-2">
          {docs.map((d) => (
            <li key={d.id}>
              <Link
                to="/documents"
                search={{ track: d.tracking }}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border-2 border-border p-3 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                <span className="truncate font-mono text-base font-bold">{d.tracking}</span>
                <StatusPill status={d.status} />
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

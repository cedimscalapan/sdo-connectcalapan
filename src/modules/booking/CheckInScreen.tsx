import { Link } from "@tanstack/react-router";
import { QrCode as QrIcon, SearchX } from "lucide-react";
import { useState } from "react";

import { matchPerson } from "@/lib/actions";
import { ymd } from "@/lib/dates";
import { useApp } from "@/lib/store";
import {
  BigButton,
  EmptyState,
  Field,
  PageHeader,
  Panel,
  StatusPill,
  TextInput,
} from "@/modules/shared/ui";
import { PassCard } from "@/modules/visits/PassCard";

/** Public check-in: find your booking and show its code at the entrance. */
export function CheckInScreen({ presetRef }: { presetRef: string | undefined }) {
  const { s, t, me } = useApp();
  const [query, setQuery] = useState(presetRef ?? "");
  const [asked, setAsked] = useState(Boolean(presetRef));
  const today = ymd(new Date());

  const q = query.trim().toUpperCase();
  const person = me ?? (asked && q ? matchPerson(s, query, query) : null);
  const found = s.appointments
    .filter((a) => a.status !== "declined" && a.date >= today)
    .filter((a) =>
      person ? a.personId === person.id : asked && q !== "" && (a.ref === q || a.token === q),
    )
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
    .slice(0, 3);

  return (
    <div>
      <PageHeader
        title={t("Check in")}
        subtitle={t(
          "Find your booking and show its code. The Front Desk will confirm your check-in.",
        )}
      />
      {!me && (
        <form
          className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            setAsked(true);
          }}
        >
          <Field label={t("Booking reference or mobile number")} htmlFor="find">
            <TextInput
              id="find"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setAsked(false);
              }}
              placeholder="APT-0001"
            />
          </Field>
          <BigButton type="submit">{t("Find my booking")}</BigButton>
        </form>
      )}

      {found.length === 0 && (asked || me) && (
        <EmptyState
          icon={SearchX}
          title={t("No upcoming booking found")}
          text={t("Check the reference, or book a visit. Walk-ins can check in at the Front Desk.")}
        >
          <BigButton asChild className="mt-2">
            <Link to="/book">{t("Book a visit")}</Link>
          </BigButton>
        </EmptyState>
      )}
      {found.length === 0 && !asked && !me && (
        <EmptyState
          icon={QrIcon}
          title={t("Find your booking to see your code")}
          text={t("No booking? You can still walk in and check in at the Front Desk.")}
        />
      )}

      <div className="grid gap-4">
        {found.map((a) => {
          const visit = s.visits.find((v) => v.appointmentId === a.id);
          return (
            <Panel key={a.id}>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <StatusPill
                  status={visit ? visit.status : a.status === "pending" ? "pending" : "booked"}
                />
              </div>
              <PassCard
                pass={{
                  token: a.token,
                  title: a.ref,
                  name: me ? me.name : null,
                  officeId: a.officeId,
                  serviceId: a.serviceId,
                  date: a.date,
                  time: a.time,
                  priority: a.priority,
                }}
              />
              {visit?.status === "complete" && !visit.surveyDone && (
                <BigButton asChild className="mt-4">
                  <Link to="/survey" search={{ token: visit.token }}>
                    {t("Rate our service")}
                  </Link>
                </BigButton>
              )}
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

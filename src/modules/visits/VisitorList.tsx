import {
  CalendarClock,
  Check,
  MoreVertical,
  Play,
  ScanLine,
  Ticket,
  UserPlus,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import {
  addTrailStop,
  checkInAppointment,
  checkInWalkIn,
  closedReason,
  completeVisit,
  markNoShow,
  matchPerson,
  officeName,
  officeOf,
  personOf,
  recordScan,
  rescheduleAppointment,
  serviceOf,
  setAppointmentStatus,
  slotsFor,
  startServing,
} from "@/lib/actions";
import { addDays, fmtClock, fmtDate, fmtTime, ymd } from "@/lib/dates";
import { flags } from "@/lib/flags";
import { useApp } from "@/lib/store";
import type { Appointment, Priority, Visit } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PrintSheet } from "@/modules/shared/PrintSheet";
import {
  BigButton,
  EmptyState,
  Field,
  PRIORITY_LABEL,
  Panel,
  Pill,
  PrintButton,
  PriorityPill,
  SelectInput,
  StatusPill,
  TextInput,
} from "@/modules/shared/ui";

import { PassCard, type PassInfo } from "./PassCard";

const PRIORITIES: Priority[] = ["none", "senior", "pwd", "pregnant"];

type Dlg =
  | { kind: "checkin"; apptId: string }
  | { kind: "walkin" }
  | { kind: "pass"; visitId: string }
  | { kind: "resched"; apptId: string }
  | { kind: "trail"; visitId: string }
  | null;

interface Row {
  key: string;
  appt: Appointment | null;
  visit: Visit | null;
  personId: string;
  officeId: string;
  serviceId: string | null;
  sort: string;
  timeLabel: string;
  status: string;
  priority: Priority;
  token: string;
  ref: string;
}

function PriorityPicker({ value, onChange }: { value: Priority; onChange: (p: Priority) => void }) {
  const { t } = useApp();
  return (
    <fieldset>
      <legend className="mb-1.5 text-base font-bold">{t("Priority lane")}</legend>
      <div className="grid grid-cols-2 gap-2">
        {PRIORITIES.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={value === p}
            onClick={() => onChange(p)}
            className="min-h-12 rounded-xl border-2 border-border bg-card px-2 text-base font-bold focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring aria-pressed:border-accent-foreground aria-pressed:bg-accent aria-pressed:text-accent-foreground"
          >
            {t(PRIORITY_LABEL[p])}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Today's visitors with one status each, plus booking requests.
 * Front Desk sees every office; Office Staff pass their own officeId.
 */
export function VisitorList({
  officeId,
  canWalkIn,
}: {
  officeId: string | null;
  canWalkIn: boolean;
}) {
  const { s, t, lang, run } = useApp();
  const [query, setQuery] = useState("");
  const [dlg, setDlg] = useState<Dlg>(null);
  const [priority, setPriority] = useState<Priority>("none");
  const today = ymd(new Date());

  const rows = useMemo(() => {
    const list: Row[] = [];
    for (const a of s.appointments) {
      if (a.date !== today || a.status === "declined") continue;
      if (s.visits.some((v) => v.appointmentId === a.id)) continue;
      list.push({
        key: a.id,
        appt: a,
        visit: null,
        personId: a.personId,
        officeId: a.officeId,
        serviceId: a.serviceId,
        sort: a.time,
        timeLabel: fmtClock(a.time, lang),
        status: a.status === "pending" ? "pending" : "booked",
        priority: a.priority,
        token: a.token,
        ref: a.ref,
      });
    }
    for (const v of s.visits) {
      if (v.date !== today) continue;
      const appt = s.appointments.find((a) => a.id === v.appointmentId) ?? null;
      const ts = v.checkedInAt ?? v.history[0]?.at ?? 0;
      list.push({
        key: v.id,
        appt,
        visit: v,
        personId: v.personId,
        officeId: v.officeId,
        serviceId: v.serviceId,
        sort: appt ? appt.time : new Date(ts).toTimeString().slice(0, 5),
        timeLabel: appt ? fmtClock(appt.time, lang) : fmtTime(ts, lang),
        status: v.status,
        priority: v.priority,
        token: v.token,
        ref: appt ? appt.ref : t("Walk-in"),
      });
    }
    return list
      .filter(
        (r) =>
          !officeId ||
          r.officeId === officeId ||
          (r.visit?.trail.some((x) => x.officeId === officeId) ?? false),
      )
      .sort((a, b) => a.sort.localeCompare(b.sort));
  }, [s.appointments, s.visits, today, lang, officeId, t]);

  const q = query.trim().toLowerCase();
  const qDigits = q.replace(/\D/g, "");
  const shown = rows.filter((r) => {
    if (!q) return true;
    const person = personOf(s, r.personId);
    return (
      (person?.name.toLowerCase().includes(q) ?? false) ||
      (qDigits.length >= 4 && (person?.phone.replace(/\D/g, "").includes(qDigits) ?? false)) ||
      r.ref.toLowerCase() === q ||
      r.token.toLowerCase() === q
    );
  });

  const requests = s.appointments
    .filter(
      (a) => a.status === "pending" && a.date > today && (!officeId || a.officeId === officeId),
    )
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

  function onScan() {
    const hit = run((state, ctx) => recordScan(state, query, ctx));
    if (hit && hit.kind !== "document")
      toast.info(t("Scan recorded. A scan never checks in or approves: tap a button to act."));
  }

  function passOf(visit: Visit): PassInfo {
    const appt = s.appointments.find((a) => a.id === visit.appointmentId);
    return {
      token: visit.token,
      title: appt ? appt.ref : t("Walk-in"),
      name: personOf(s, visit.personId)?.name ?? null,
      officeId: visit.officeId,
      serviceId: visit.serviceId,
      date: visit.date,
      time: appt ? appt.time : null,
      priority: visit.priority,
    };
  }

  const dlgVisit =
    dlg && (dlg.kind === "pass" || dlg.kind === "trail")
      ? s.visits.find((v) => v.id === dlg.visitId)
      : undefined;
  const dlgAppt =
    dlg && (dlg.kind === "checkin" || dlg.kind === "resched")
      ? s.appointments.find((a) => a.id === dlg.apptId)
      : undefined;

  return (
    <div className="grid gap-4">
      <form
        className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          onScan();
        }}
      >
        <Field
          label={t("Search by name or phone, or scan a QR")}
          htmlFor="visitor-search"
          hint={t("A handheld scanner types the code here. Press Enter to record the scan.")}
        >
          <div className="relative">
            <ScanLine
              className="pointer-events-none absolute left-3 top-3.5 size-5 text-muted-foreground"
              aria-hidden
            />
            <TextInput
              id="visitor-search"
              className="pl-10"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("Name, phone, reference or code")}
            />
          </div>
        </Field>
        {canWalkIn && (
          <BigButton
            type="button"
            variant="secondary"
            onClick={() => {
              setPriority("none");
              setDlg({ kind: "walkin" });
            }}
          >
            <UserPlus aria-hidden /> {t("Walk-in")}
          </BigButton>
        )}
      </form>

      <h2 className="text-xl font-bold">
        {t("Today's list")} <span className="text-muted-foreground">({shown.length})</span>
      </h2>
      {shown.length === 0 && (
        <EmptyState
          icon={Users}
          title={q ? t("No visitor matches your search") : t("No visitors yet today")}
          text={
            q
              ? t("Check the spelling, or add a walk-in.")
              : t("Bookings and walk-ins for today will appear here.")
          }
        />
      )}
      <ul className="grid gap-3">
        {shown.map((r) => {
          const person = personOf(s, r.personId);
          const service = serviceOf(s, r.officeId, r.serviceId);
          const { visit, appt } = r;
          return (
            <li key={r.key}>
              <Panel className="grid gap-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xl font-bold">{person?.name ?? t("Visitor")}</p>
                    <p className="text-base text-muted-foreground">
                      {r.timeLabel} · {officeName(s, r.officeId)}
                      {service && <> · {service.name}</>}
                    </p>
                    <p className="text-sm text-muted-foreground">{r.ref}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusPill status={r.status} />
                    <PriorityPill priority={r.priority} />
                  </div>
                </div>

                {visit && visit.trail.length > 0 && (
                  <ol className="grid gap-1 rounded-xl bg-muted p-3 text-sm">
                    {visit.trail.map((stop) => (
                      <li key={`${stop.officeId}${stop.timeOut}`}>
                        <strong>{officeName(s, stop.officeId)}</strong> ·{" "}
                        {fmtTime(stop.timeIn, lang)} – {fmtTime(stop.timeOut, lang)} ·{" "}
                        {stop.outcome}
                      </li>
                    ))}
                  </ol>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {!visit && appt && (
                    <>
                      <BigButton
                        onClick={() => {
                          setPriority(appt.priority);
                          setDlg({ kind: "checkin", apptId: appt.id });
                        }}
                      >
                        <Check aria-hidden /> {t("Check in")}
                      </BigButton>
                      {appt.status === "pending" && (
                        <BigButton
                          variant="secondary"
                          onClick={() =>
                            run((state, ctx) =>
                              setAppointmentStatus(state, appt.id, "confirmed", ctx),
                            )
                          }
                        >
                          {t("Confirm")}
                        </BigButton>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <BigButton
                            variant="outline"
                            aria-label={t("More actions for {name}", {
                              name: person?.name ?? r.ref,
                            })}
                          >
                            <MoreVertical aria-hidden /> {t("More")}
                          </BigButton>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="text-base">
                          <DropdownMenuItem
                            className="min-h-11 text-base"
                            onSelect={() => setDlg({ kind: "resched", apptId: appt.id })}
                          >
                            {t("Reschedule")}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="min-h-11 text-base"
                            onSelect={() =>
                              run((state, ctx) =>
                                setAppointmentStatus(state, appt.id, "declined", ctx),
                              )
                            }
                          >
                            {t("Decline")}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="min-h-11 text-base"
                            onSelect={() => run((state, ctx) => markNoShow(state, appt.id, ctx))}
                          >
                            {t("No-show")}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </>
                  )}
                  {visit?.status === "checked_in" && (
                    <BigButton
                      variant="secondary"
                      onClick={() => run((state, ctx) => startServing(state, visit.id, ctx))}
                    >
                      <Play aria-hidden /> {t("Start serving")}
                    </BigButton>
                  )}
                  {visit && (visit.status === "checked_in" || visit.status === "being_served") && (
                    <>
                      <BigButton
                        onClick={() => {
                          if (run((state, ctx) => completeVisit(state, visit.id, ctx)))
                            toast.success(
                              t("Service complete. The survey is now open for this visitor."),
                            );
                        }}
                      >
                        <Check aria-hidden /> {t("Mark service complete")}
                      </BigButton>
                      {flags.visitTrail && (
                        <BigButton
                          variant="outline"
                          onClick={() => setDlg({ kind: "trail", visitId: visit.id })}
                        >
                          {t("Served at an office")}
                        </BigButton>
                      )}
                    </>
                  )}
                  {visit && visit.status !== "no_show" && (
                    <BigButton
                      variant="outline"
                      onClick={() => setDlg({ kind: "pass", visitId: visit.id })}
                    >
                      <Ticket aria-hidden /> {t("Pass")}
                    </BigButton>
                  )}
                  {visit?.status === "complete" && (
                    <>
                      <Pill tone="muted">
                        {t("Visit length: {n} min", { n: visit.minutes ?? 0 })}
                      </Pill>
                      <Pill tone={visit.surveyDone ? "ok" : "warn"}>
                        {visit.surveyDone ? t("Survey answered") : t("Survey waiting")}
                      </Pill>
                    </>
                  )}
                </div>
              </Panel>
            </li>
          );
        })}
      </ul>

      <h2 className="mt-2 text-xl font-bold">
        {t("Booking requests")} <span className="text-muted-foreground">({requests.length})</span>
      </h2>
      {requests.length === 0 && (
        <EmptyState
          icon={CalendarClock}
          title={t("No booking requests waiting")}
          text={t("New bookings that need confirmation will appear here.")}
        />
      )}
      <ul className="grid gap-3">
        {requests.map((a) => (
          <li key={a.id}>
            <Panel className="grid gap-3">
              <div className="min-w-0">
                <p className="truncate text-lg font-bold">{personOf(s, a.personId)?.name}</p>
                <p className="text-base text-muted-foreground">
                  {fmtDate(a.date, lang)} · {fmtClock(a.time, lang)} · {officeName(s, a.officeId)} ·{" "}
                  {a.ref}
                </p>
                <div className="mt-1">
                  <PriorityPill priority={a.priority} />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <BigButton
                  onClick={() =>
                    run((state, ctx) => setAppointmentStatus(state, a.id, "confirmed", ctx))
                  }
                >
                  {t("Confirm")}
                </BigButton>
                <BigButton
                  variant="outline"
                  onClick={() => setDlg({ kind: "resched", apptId: a.id })}
                >
                  {t("Reschedule")}
                </BigButton>
                <BigButton
                  variant="outline"
                  onClick={() =>
                    run((state, ctx) => setAppointmentStatus(state, a.id, "declined", ctx))
                  }
                >
                  {t("Decline")}
                </BigButton>
              </div>
            </Panel>
          </li>
        ))}
      </ul>

      <Dialog open={dlg !== null} onOpenChange={(open) => !open && setDlg(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl">
          {dlg?.kind === "checkin" && dlgAppt && (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl">
                  {t("Check in {name}", {
                    name: personOf(s, dlgAppt.personId)?.name ?? dlgAppt.ref,
                  })}
                </DialogTitle>
                <DialogDescription className="text-base">
                  {officeName(s, dlgAppt.officeId)} · {fmtClock(dlgAppt.time, lang)}
                </DialogDescription>
              </DialogHeader>
              <PriorityPicker value={priority} onChange={setPriority} />
              <BigButton
                onClick={() => {
                  const visit = run((state, ctx) =>
                    checkInAppointment(state, dlgAppt.id, priority, ctx),
                  );
                  if (visit) setDlg({ kind: "pass", visitId: visit.id });
                }}
              >
                <Check aria-hidden /> {t("Check in now")}
              </BigButton>
            </>
          )}
          {dlg?.kind === "walkin" && (
            <WalkInForm
              priority={priority}
              setPriority={setPriority}
              defaultOffice={officeId ?? "records"}
              onDone={(visitId) => setDlg({ kind: "pass", visitId })}
            />
          )}
          {dlg?.kind === "pass" && dlgVisit && (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl">{t("Checked in")}</DialogTitle>
                <DialogDescription className="text-base">
                  {t("Give the visitor this pass and point them to the office.")}
                </DialogDescription>
              </DialogHeader>
              <PassCard pass={passOf(dlgVisit)} />
              <PrintButton label={t("Print pass")} />
              <PrintSheet>
                <PassCard pass={passOf(dlgVisit)} />
              </PrintSheet>
            </>
          )}
          {dlg?.kind === "resched" && dlgAppt && (
            <RescheduleForm appt={dlgAppt} onDone={() => setDlg(null)} />
          )}
          {dlg?.kind === "trail" && dlgVisit && (
            <TrailForm
              visit={dlgVisit}
              defaultOffice={officeId ?? dlgVisit.officeId}
              onDone={() => setDlg(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function WalkInForm({
  priority,
  setPriority,
  defaultOffice,
  onDone,
}: {
  priority: Priority;
  setPriority: (p: Priority) => void;
  defaultOffice: string;
  onDone: (visitId: string) => void;
}) {
  const { s, t, run } = useApp();
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [officeId, setOfficeId] = useState(defaultOffice);
  const known = phone ? matchPerson(s, phone, "") : null;
  const office = officeOf(s, officeId);
  const [serviceId, setServiceId] = useState("");
  const service = office?.services.find((x) => x.id === serviceId) ?? office?.services[0];
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const visit = run((state, ctx) =>
          checkInWalkIn(
            state,
            {
              name: known?.name ?? name,
              phone,
              officeId,
              serviceId: service?.id ?? null,
              priority,
            },
            ctx,
          ),
        );
        if (visit) onDone(visit.id);
      }}
    >
      <DialogHeader>
        <DialogTitle className="text-2xl">{t("Check in a walk-in")}</DialogTitle>
        <DialogDescription className="text-base">
          {t("Returning visitors are matched by phone, so nothing is typed twice.")}
        </DialogDescription>
      </DialogHeader>
      <Field label={t("Mobile number")} htmlFor="w-phone">
        <TextInput
          id="w-phone"
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </Field>
      {known ? (
        <p className="rounded-xl bg-success p-3 text-base font-bold text-success-foreground">
          {t("Returning visitor: {name}", { name: known.name })}
        </p>
      ) : (
        <Field label={t("Full name")} htmlFor="w-name">
          <TextInput id="w-name" required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
      )}
      <Field label={t("Which office?")} htmlFor="w-office">
        <SelectInput
          id="w-office"
          value={officeId}
          onChange={(e) => {
            setOfficeId(e.target.value);
            setServiceId("");
          }}
        >
          {s.offices.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </SelectInput>
      </Field>
      <Field label={t("What do you need?")} htmlFor="w-service">
        <SelectInput
          id="w-service"
          value={service?.id ?? ""}
          onChange={(e) => setServiceId(e.target.value)}
        >
          {office?.services.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </SelectInput>
      </Field>
      <PriorityPicker value={priority} onChange={setPriority} />
      <BigButton type="submit">
        <Check aria-hidden /> {t("Check in now")}
      </BigButton>
    </form>
  );
}

function RescheduleForm({ appt, onDone }: { appt: Appointment; onDone: () => void }) {
  const { s, t, lang, run } = useApp();
  const [now] = useState(() => Date.now());
  const today = ymd(new Date(now));
  const days = Array.from({ length: 21 }, (_, i) => addDays(today, i)).filter(
    (d) => !closedReason(s, d) && slotsFor(s, appt.officeId, d, now).some((x) => x.free),
  );
  const [date, setDate] = useState(days[0] ?? today);
  const slots = slotsFor(s, appt.officeId, date, now).filter((x) => x.free);
  const [time, setTime] = useState("");
  const chosen = slots.find((x) => x.time === time)?.time ?? slots[0]?.time ?? "";
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (run((state, ctx) => rescheduleAppointment(state, appt.id, date, chosen, ctx))) {
          toast.success(t("Booking moved. The visitor was notified."));
          onDone();
        } else toast.error(t("That time was just taken. Please pick another slot."));
      }}
    >
      <DialogHeader>
        <DialogTitle className="text-2xl">{t("Reschedule {ref}", { ref: appt.ref })}</DialogTitle>
        <DialogDescription className="text-base">{officeName(s, appt.officeId)}</DialogDescription>
      </DialogHeader>
      <Field label={t("Pick a day")} htmlFor="r-date">
        <SelectInput
          id="r-date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setTime("");
          }}
        >
          {days.map((d) => (
            <option key={d} value={d}>
              {fmtDate(d, lang)}
            </option>
          ))}
        </SelectInput>
      </Field>
      <Field label={t("Pick a time")} htmlFor="r-time">
        <SelectInput id="r-time" value={chosen} onChange={(e) => setTime(e.target.value)}>
          {slots.map((x) => (
            <option key={x.time} value={x.time}>
              {fmtClock(x.time, lang)}
            </option>
          ))}
        </SelectInput>
      </Field>
      <BigButton type="submit" disabled={!chosen}>
        {t("Save new time")}
      </BigButton>
    </form>
  );
}

function TrailForm({
  visit,
  defaultOffice,
  onDone,
}: {
  visit: Visit;
  defaultOffice: string;
  onDone: () => void;
}) {
  const { s, t, run } = useApp();
  const [officeId, setOfficeId] = useState(defaultOffice);
  const [outcome, setOutcome] = useState("");
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        run((state, ctx) => addTrailStop(state, visit.id, officeId, outcome, ctx));
        onDone();
      }}
    >
      <DialogHeader>
        <DialogTitle className="text-2xl">{t("Served at an office")}</DialogTitle>
        <DialogDescription className="text-base">
          {t("Optional, for visits that pass through more than one office.")}
        </DialogDescription>
      </DialogHeader>
      <Field label={t("Which office?")} htmlFor="t-office">
        <SelectInput id="t-office" value={officeId} onChange={(e) => setOfficeId(e.target.value)}>
          {s.offices.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </SelectInput>
      </Field>
      <Field label={t("Outcome")} htmlFor="t-outcome">
        <TextInput
          id="t-outcome"
          value={outcome}
          onChange={(e) => setOutcome(e.target.value)}
          placeholder={t("e.g. Form checked")}
        />
      </Field>
      <BigButton type="submit">{t("Record served")}</BigButton>
    </form>
  );
}

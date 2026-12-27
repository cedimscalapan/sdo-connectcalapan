import { Link } from "@tanstack/react-router";
import { CalendarX, Check, ChevronLeft, ChevronRight, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import {
  bookAppointment,
  closedReason,
  matchPerson,
  nextFreeSlot,
  officeOf,
  slotsFor,
} from "@/lib/actions";
import { addDays, fmtClock, fmtDate, ymd } from "@/lib/dates";
import { useApp } from "@/lib/store";
import type { Appointment, Priority } from "@/lib/types";
import { PrintSheet } from "@/modules/shared/PrintSheet";
import {
  BigButton,
  EmptyState,
  Field,
  PRIORITY_LABEL,
  PageHeader,
  Panel,
  PrintButton,
  SelectInput,
  TextInput,
} from "@/modules/shared/ui";
import { PassCard, type PassInfo } from "@/modules/visits/PassCard";

const PRIORITIES: Priority[] = ["none", "senior", "pwd", "pregnant"];

export function BookScreen({ presetOffice }: { presetOffice: string | undefined }) {
  const { s, t, lang, me, run } = useApp();
  const [now] = useState(() => Date.now());
  const today = ymd(new Date(now));

  // Defaults everywhere: the user's last office and the next free slot.
  const firstOffice =
    (presetOffice && officeOf(s, presetOffice)?.id) || me?.lastOfficeId || s.offices[0]?.id || "";
  const [step, setStep] = useState(1);
  const [officeId, setOfficeId] = useState(firstOffice);
  const office = officeOf(s, officeId);
  const [serviceId, setServiceId] = useState(office?.services[0]?.id ?? "");
  const firstSlot = useMemo(() => nextFreeSlot(s, firstOffice, now), [s, firstOffice, now]);
  const [date, setDate] = useState(firstSlot?.date ?? today);
  const [time, setTime] = useState(firstSlot?.time ?? "");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [priority, setPriority] = useState<Priority>("none");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Appointment | null>(null);

  const days = useMemo(() => Array.from({ length: 10 }, (_, i) => addDays(today, i)), [today]);
  const slots = slotsFor(s, officeId, date, now);
  const closed = closedReason(s, date);
  const known = me ?? (phone || email ? matchPerson(s, phone, email) : null);

  function chooseOffice(id: string) {
    setOfficeId(id);
    setServiceId(officeOf(s, id)?.services[0]?.id ?? "");
    const next = nextFreeSlot(s, id, now);
    setDate(next?.date ?? today);
    setTime(next?.time ?? "");
  }

  function chooseDate(d: string) {
    setDate(d);
    setTime(slotsFor(s, officeId, d, now).find((x) => x.free)?.time ?? "");
  }

  async function submit() {
    const result = await run("bookAppointment", {
      name: known?.name ?? name,
      phone: known?.phone ?? phone,
      email: known?.email ?? email,
      officeId,
      serviceId,
      date,
      time,
      priority,
      consent,
    });
    if (!result) return;
    if (result.ok) {
      setDone(result.appointment);
      setError("");
      toast.success(t("Booking sent"));
      return;
    }
    setError(
      result.reason === "consent"
        ? t("Please tick the privacy consent box to continue.")
        : result.reason === "details"
          ? t("Please enter your name and a phone number or email.")
          : t("That time was just taken. Please pick another slot."),
    );
    if (result.reason === "slot") setStep(2);
  }

  if (!office) {
    return (
      <div>
        <PageHeader title={t("Book a visit")} />
        <EmptyState
          icon={CalendarX}
          title={t("No offices are open for booking yet")}
          text={t("Please ask the Front Desk for help.")}
        />
      </div>
    );
  }

  if (done) {
    const pass: PassInfo = {
      token: done.token,
      title: done.ref,
      name: known?.name ?? name,
      officeId: done.officeId,
      serviceId: done.serviceId,
      date: done.date,
      time: done.time,
      priority: done.priority,
    };
    return (
      <div>
        <PageHeader
          title={t("Booking sent")}
          subtitle={t("Show this code at the entrance. The Front Desk will confirm your check-in.")}
        />
        <Panel>
          <PassCard pass={pass} />
        </Panel>
        <p className="mt-3 text-base text-muted-foreground">
          {t("The office will confirm your booking. Your reference is {ref}.", { ref: done.ref })}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <PrintButton label={t("Print pass")} />
          <BigButton asChild variant="outline">
            <Link to="/directory" search={{ office: done.officeId }}>
              {t("See the map")}
            </Link>
          </BigButton>
          <BigButton asChild>
            <Link to="/">{t("Done")}</Link>
          </BigButton>
        </div>
        <PrintSheet>
          <PassCard pass={pass} />
        </PrintSheet>
      </div>
    );
  }

  const service = office.services.find((x) => x.id === serviceId);

  return (
    <div>
      <PageHeader title={t("Book a visit")} subtitle={t("Step {n} of 3", { n: step })} />
      <ol className="mb-6 grid grid-cols-3 gap-2" aria-label={t("Booking progress")}>
        {["Office & service", "Date & time", "Your details"].map((label, i) => (
          <li
            key={label}
            aria-current={step === i + 1 ? "step" : undefined}
            className={`flex min-w-0 flex-col gap-2 rounded-xl border p-2 sm:p-3 text-xs font-semibold sm:flex-row sm:items-center sm:text-sm ${i + 1 === step ? "border-primary bg-secondary text-primary" : "border-border bg-card text-muted-foreground"}`}
          >
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs ${i + 1 <= step ? "bg-primary text-primary-foreground" : "bg-muted"}`}
            >
              {i + 1 < step ? <Check className="size-3.5" aria-hidden /> : i + 1}
            </span>
            {t(label)}
          </li>
        ))}
      </ol>

      {step === 1 && (
        <div className="grid min-w-0 gap-4">
          {me && time && (
            <Panel className="border-accent-foreground bg-accent text-accent-foreground">
              <p className="flex items-center gap-2 text-lg font-bold">
                <Zap className="size-5" aria-hidden /> {t("Fastest: next free slot")}
              </p>
              <p className="text-base">
                {office.name} · {service?.name} · {fmtDate(date, lang)} · {fmtClock(time, lang)}
              </p>
              <p className="text-sm">
                {t("Uses your saved details. Confirm your privacy consent on the next step.")}
              </p>
              <BigButton className="mt-3" onClick={() => setStep(3)}>
                {t("Review and book")}
              </BigButton>
            </Panel>
          )}
          <Panel className="grid min-w-0 gap-4">
            <Field label={t("Which office?")} htmlFor="office">
              <SelectInput
                id="office"
                value={officeId}
                onChange={(e) => chooseOffice(e.target.value)}
              >
                {s.offices.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <fieldset className="grid gap-2">
              <legend className="mb-1 text-base font-bold">{t("What do you need?")}</legend>
              {office.services.length === 0 && (
                <p className="text-base text-muted-foreground">
                  {t("This office has no services listed yet.")}
                </p>
              )}
              {office.services.map((x) => (
                <label
                  key={x.id}
                  className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-border bg-card px-3 py-2 has-checked:border-primary has-checked:bg-secondary"
                >
                  <input
                    type="radio"
                    name="service"
                    className="size-5 accent-primary"
                    checked={serviceId === x.id}
                    onChange={() => setServiceId(x.id)}
                  />
                  <span className="min-w-0">
                    <span className="block text-base font-bold">{x.name}</span>
                    <span className="block text-sm text-muted-foreground">
                      {t("About {n} minutes", { n: x.minutes })}
                      {x.requirements.length > 0 && (
                        <>
                          {" "}
                          · {t("Bring")}: {x.requirements.join(", ")}
                        </>
                      )}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
          </Panel>
          <BigButton onClick={() => setStep(2)} disabled={!serviceId}>
            {t("Next: pick a time")} <ChevronRight aria-hidden />
          </BigButton>
        </div>
      )}

      {step === 2 && (
        <div className="grid min-w-0 gap-4">
          <Panel className="grid min-w-0 gap-4">
            <div className="min-w-0">
              <p className="mb-2 text-base font-bold">{t("Pick a day")}</p>
              <ul className="flex max-w-full gap-2 overflow-x-auto pb-2">
                {days.map((d) => {
                  const reason = closedReason(s, d);
                  return (
                    <li key={d} className="shrink-0">
                      <button
                        type="button"
                        aria-pressed={date === d}
                        onClick={() => chooseDate(d)}
                        className={`flex min-h-16 min-w-24 flex-col items-center justify-center rounded-xl border-2 px-3 text-base font-bold focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground ${
                          reason
                            ? "border-border bg-muted text-muted-foreground"
                            : "border-border bg-card"
                        }`}
                      >
                        {d === today ? t("Today") : fmtDate(d, lang)}
                        {reason && <span className="text-sm font-normal">{t("Closed")}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="min-w-0">
              <p className="mb-2 text-base font-bold">{t("Pick a time")}</p>
              {closed ? (
                <EmptyState
                  icon={CalendarX}
                  title={t("The office is closed on this day")}
                  text={
                    closed.kind === "holiday"
                      ? closed.name
                      : t("Offices are open Monday to Friday.")
                  }
                />
              ) : slots.every((x) => !x.free) ? (
                <EmptyState
                  icon={CalendarX}
                  title={t("No free slots on this day")}
                  text={t("Please pick another day.")}
                />
              ) : (
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slots.map((x) => (
                    <li key={x.time}>
                      <button
                        type="button"
                        disabled={!x.free}
                        aria-pressed={time === x.time}
                        onClick={() => setTime(x.time)}
                        className="h-12 w-full rounded-xl border-2 border-border bg-card text-base font-bold focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring disabled:bg-muted disabled:text-muted-foreground disabled:line-through aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                      >
                        {fmtClock(x.time, lang)}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Panel>
          {error && (
            <p
              role="alert"
              className="rounded-xl bg-destructive p-3 text-base font-bold text-destructive-foreground"
            >
              {error}
            </p>
          )}
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
            <BigButton variant="outline" onClick={() => setStep(1)}>
              <ChevronLeft aria-hidden /> {t("Back")}
            </BigButton>
            <BigButton
              onClick={() => {
                setError("");
                setStep(3);
              }}
              disabled={!time || !slots.some((x) => x.time === time && x.free)}
            >
              {t("Next: your details")} <ChevronRight aria-hidden />
            </BigButton>
          </div>
        </div>
      )}

      {step === 3 && (
        <form
          className="grid min-w-0 gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Panel className="bg-secondary text-secondary-foreground">
            <p className="text-lg font-bold">{office.name}</p>
            <p className="text-base">
              {service?.name} · {fmtDate(date, lang)} · {fmtClock(time, lang)}
            </p>
          </Panel>
          <Panel className="grid min-w-0 gap-4">
            {me ? (
              <p className="text-base">
                <strong>{t("Using your saved details")}</strong>
                <br />
                {me.name} · {me.phone}
              </p>
            ) : (
              <>
                <Field
                  label={t("Mobile number")}
                  htmlFor="phone"
                  hint={t("Used only to match your booking and send updates.")}
                >
                  <TextInput
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09XX XXX XXXX"
                  />
                </Field>
                {known ? (
                  <p className="rounded-xl bg-success p-3 text-base font-bold text-success-foreground">
                    <Check className="mr-1 inline size-5" aria-hidden />
                    {t(
                      "Welcome back! We already have your details, so there is nothing more to type.",
                    )}
                  </p>
                ) : (
                  <>
                    <Field label={t("Full name")} htmlFor="name">
                      <TextInput
                        id="name"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </Field>
                    <Field label={t("Email (optional)")} htmlFor="email">
                      <TextInput
                        id="email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </Field>
                  </>
                )}
              </>
            )}
            <Field label={t("Priority lane (optional)")} htmlFor="priority">
              <SelectInput
                id="priority"
                value={priority}
                onChange={(e) =>
                  setPriority(PRIORITIES.find((p) => p === e.target.value) ?? "none")
                }
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {t(PRIORITY_LABEL[p])}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-border p-3 text-base has-checked:border-primary has-checked:bg-secondary">
              <input
                type="checkbox"
                className="mt-1 size-5 accent-primary"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>
                {t(
                  "I agree that SDO Calapan may use these details to manage my visit, under the Data Privacy Act of 2012.",
                )}
              </span>
            </label>
          </Panel>
          {error && (
            <p
              role="alert"
              className="rounded-xl bg-destructive p-3 text-base font-bold text-destructive-foreground"
            >
              {error}
            </p>
          )}
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
            <BigButton type="button" variant="outline" onClick={() => setStep(2)}>
              <ChevronLeft aria-hidden /> {t("Back")}
            </BigButton>
            <BigButton type="submit">
              <Check aria-hidden /> {t("Confirm booking")}
            </BigButton>
          </div>
        </form>
      )}
    </div>
  );
}

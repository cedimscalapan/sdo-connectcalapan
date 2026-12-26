/**
 * The rules of the system as pure functions: (state, input, ctx) => { state, result }.
 * Screens never change data any other way, so every rule can be tested here.
 */
import { addDays, at, fromMinutes, parseYmd, toMinutes, ymd } from "./dates.ts";
import { flags } from "./flags.ts";
const RECORDS_OFFICE = "records";
import type {
  Appointment,
  Doc,
  DocStatus,
  Holiday,
  Notice,
  Office,
  Partner,
  Person,
  Priority,
  Service,
  State,
  Urgency,
  Visit,
  VisitStatus,
} from "./types.ts";

export interface Ctx {
  accountId?: string | null;
  now: number;
  /** Who is acting, e.g. "Front Desk" or "Guest". */
  actor: string;
  /** A fresh opaque token, used when the action creates a QR code. */
  token: string;
}
export interface Out<T> {
  state: State;
  result: T;
}

const up = <T extends { id: string }>(list: T[], id: string, fn: (x: T) => T) =>
  list.map((x) => (x.id === id ? fn(x) : x));

function log(s: State, ctx: Ctx, action: string, entity: string, detail: string): State {
  return {
    ...s,
    seq: s.seq + 1,
    audit: [{ id: `a${s.seq}`, at: ctx.now, actor: ctx.actor, action, entity, detail }, ...s.audit],
  };
}

function notify(
  s: State,
  ctx: Ctx,
  n: Pick<Notice, "personId" | "channel" | "title" | "body">,
): State {
  return {
    ...s,
    seq: s.seq + 1,
    notifications: [{ ...n, id: `n${s.seq}`, at: ctx.now, read: false }, ...s.notifications],
  };
}

export const officeOf = (s: State, id: string): Office | undefined =>
  s.offices.find((o) => o.id === id);
export const officeName = (s: State, id: string) => officeOf(s, id)?.name ?? id;
export const personOf = (s: State, id: string): Person | undefined =>
  s.people.find((p) => p.id === id);
export const serviceOf = (
  s: State,
  officeId: string,
  serviceId: string | null,
): Service | undefined => officeOf(s, officeId)?.services.find((x) => x.id === serviceId);

/* ---------- People: never ask for the same data twice ---------- */

const digits = (phone: string) => phone.replace(/\D/g, "").slice(-10);

export function matchPerson(s: State, phone: string, email: string): Person | null {
  const d = digits(phone);
  const e = email.trim().toLowerCase();
  return (
    s.people.find(
      (p) => (d.length >= 7 && digits(p.phone) === d) || (e !== "" && p.email.toLowerCase() === e),
    ) ?? null
  );
}

function upsertPerson(
  s: State,
  name: string,
  phone: string,
  email: string,
  officeId: string | null,
  accountId?: string | null,
): [State, Person] {
  const found =
    accountId === undefined
      ? matchPerson(s, phone, email)
      : accountId
        ? s.people.find((p) => p.accountId === accountId)
        : null;
  if (found) {
    const next: Person = {
      ...found,
      phone: found.phone || phone.trim(),
      email: found.email || email.trim(),
      lastOfficeId: officeId ?? found.lastOfficeId,
    };
    return [{ ...s, people: up(s.people, found.id, () => next) }, next];
  }
  const person: Person = {
    id: `p${s.seq}`,
    name: name.trim(),
    phone: phone.trim(),
    email: email.trim(),
    registered: Boolean(accountId),
    ...(accountId ? { accountId } : {}),
    lastOfficeId: officeId,
  };
  return [{ ...s, seq: s.seq + 1, people: [...s.people, person] }, person];
}

/* ---------- Booking: office hours and blackout dates ---------- */

export function closedReason(
  s: State,
  date: string,
): { kind: "weekend" | "holiday"; name: string } | null {
  const holiday = s.holidays.find((h) => h.date === date);
  if (holiday) return { kind: "holiday", name: holiday.name };
  const dow = parseYmd(date).getDay();
  if (dow === 0 || dow === 6) return { kind: "weekend", name: "Weekend" };
  return null;
}

export interface Slot {
  time: string;
  free: boolean;
}

/** 30-minute slots inside the office's hours, skipping the noon break. Empty on closed days. */
export function slotsFor(s: State, officeId: string, date: string, now: number): Slot[] {
  const office = officeOf(s, officeId);
  if (!office || closedReason(s, date)) return [];
  const taken = new Set(
    s.appointments
      .filter((a) => a.officeId === officeId && a.date === date && a.status !== "declined")
      .map((a) => a.time),
  );
  const slots: Slot[] = [];
  for (let m = toMinutes(office.open); m + 30 <= toMinutes(office.close); m += 30) {
    if (m >= 12 * 60 && m < 13 * 60) continue;
    const time = fromMinutes(m);
    slots.push({
      time,
      free:
        !taken.has(time) &&
        !s.occupied?.includes([officeId, date, time].join("|")) &&
        Date.parse(date + "T" + time + ":00+08:00") > now,
    });
  }
  return slots;
}

export function nextFreeSlot(
  s: State,
  officeId: string,
  now: number,
): { date: string; time: string } | null {
  let date = ymd(new Date(now));
  for (let i = 0; i < 45; i++) {
    const free = slotsFor(s, officeId, date, now).find((x) => x.free);
    if (free) return { date, time: free.time };
    date = addDays(date, 1);
  }
  return null;
}

export interface BookInput {
  name: string;
  phone: string;
  email: string;
  officeId: string;
  serviceId: string;
  date: string;
  time: string;
  priority: Priority;
  consent: boolean;
}
export type BookResult =
  { ok: true; appointment: Appointment } | { ok: false; reason: "consent" | "details" | "slot" };

export function bookAppointment(s: State, input: BookInput, ctx: Ctx): Out<BookResult> {
  if (!input.consent) return { state: s, result: { ok: false, reason: "consent" } };
  if (!input.name.trim() || (!input.phone.trim() && !input.email.trim()))
    return { state: s, result: { ok: false, reason: "details" } };
  const slot = slotsFor(s, input.officeId, input.date, ctx.now).find((x) => x.time === input.time);
  if (!slot?.free) return { state: s, result: { ok: false, reason: "slot" } };
  const [s1, person] = upsertPerson(
    s,
    input.name,
    input.phone,
    input.email,
    input.officeId,
    ctx.accountId,
  );
  const appointment: Appointment = {
    id: `ap${s1.seq}`,
    ref: `APT-${String(s1.apptSeq).padStart(4, "0")}`,
    token: ctx.token,
    personId: person.id,
    officeId: input.officeId,
    serviceId: input.serviceId,
    date: input.date,
    time: input.time,
    status: "pending",
    priority: input.priority,
    createdAt: ctx.now,
  };
  let next: State = {
    ...s1,
    seq: s1.seq + 1,
    apptSeq: s1.apptSeq + 1,
    appointments: [...s1.appointments, appointment],
  };
  next = log(
    next,
    ctx,
    "Booked appointment",
    appointment.ref,
    `${officeName(next, input.officeId)} · ${input.date} ${input.time}`,
  );
  return { state: next, result: { ok: true, appointment } };
}

export function setAppointmentStatus(
  s: State,
  id: string,
  status: "confirmed" | "declined",
  ctx: Ctx,
): Out<boolean> {
  const appt = s.appointments.find((a) => a.id === id);
  if (!appt) return { state: s, result: false };
  let next: State = { ...s, appointments: up(s.appointments, id, (a) => ({ ...a, status })) };
  next = notify(next, ctx, {
    personId: appt.personId,
    channel: "in-app",
    title: status === "confirmed" ? "Booking confirmed" : "Booking declined",
    body:
      status === "confirmed"
        ? `Your booking ${appt.ref} at ${officeName(s, appt.officeId)} is confirmed.`
        : `Your booking ${appt.ref} at ${officeName(s, appt.officeId)} was declined. Please book another time.`,
  });
  next = log(
    next,
    ctx,
    status === "confirmed" ? "Confirmed booking" : "Declined booking",
    appt.ref,
    officeName(s, appt.officeId),
  );
  return { state: next, result: true };
}

export function rescheduleAppointment(
  s: State,
  id: string,
  date: string,
  time: string,
  ctx: Ctx,
): Out<boolean> {
  const appt = s.appointments.find((a) => a.id === id);
  if (!appt) return { state: s, result: false };
  const slot = slotsFor(s, appt.officeId, date, ctx.now).find((x) => x.time === time);
  if (!slot?.free) return { state: s, result: false };
  let next: State = {
    ...s,
    appointments: up(s.appointments, id, (a) => ({ ...a, date, time, status: "confirmed" })),
  };
  next = notify(next, ctx, {
    personId: appt.personId,
    channel: "in-app",
    title: "Booking rescheduled",
    body: `Your booking ${appt.ref} was moved to ${date} at ${time}.`,
  });
  next = log(next, ctx, "Rescheduled booking", appt.ref, `${date} ${time}`);
  return { state: next, result: true };
}

/* ---------- Visits: check-in, service, completion ---------- */

function newVisit(
  s: State,
  ctx: Ctx,
  v: Pick<Visit, "token" | "personId" | "appointmentId" | "officeId" | "serviceId" | "priority">,
  status: VisitStatus,
): Visit {
  return {
    ...v,
    id: `v${s.seq}`,
    date: new Date(ctx.now + 28800000).toISOString().slice(0, 10),
    status,
    checkedInAt: status === "checked_in" ? ctx.now : null,
    servedAt: null,
    completedAt: null,
    minutes: null,
    history: [{ status, at: ctx.now, by: ctx.actor }],
    trail: [],
    surveyDone: false,
  };
}

/** One scan or tap at the entrance. Checking in twice returns the same visit. */
export function checkInAppointment(
  s: State,
  appointmentId: string,
  priority: Priority,
  ctx: Ctx,
): Out<Visit | null> {
  const existing = s.visits.find((v) => v.appointmentId === appointmentId);
  if (existing) return { state: s, result: existing };
  const appt = s.appointments.find((a) => a.id === appointmentId);
  if (!appt || appt.status === "declined") return { state: s, result: null };
  const visit = newVisit(
    s,
    ctx,
    {
      token: appt.token,
      personId: appt.personId,
      appointmentId,
      officeId: appt.officeId,
      serviceId: appt.serviceId,
      priority,
    },
    "checked_in",
  );
  let next: State = {
    ...s,
    seq: s.seq + 1,
    visits: [...s.visits, visit],
    appointments: up(s.appointments, appointmentId, (a) => ({
      ...a,
      status: "confirmed",
      priority,
    })),
  };
  next = log(next, ctx, "Checked in visitor", appt.ref, officeName(s, appt.officeId));
  return { state: next, result: visit };
}

export interface WalkInInput {
  name: string;
  phone: string;
  officeId: string;
  serviceId: string | null;
  priority: Priority;
}

export function checkInWalkIn(s: State, input: WalkInInput, ctx: Ctx): Out<Visit | null> {
  if (!input.name.trim()) return { state: s, result: null };
  const [s1, person] = upsertPerson(s, input.name, input.phone, "", input.officeId, ctx.accountId);
  const visit = newVisit(
    s1,
    ctx,
    {
      token: ctx.token,
      personId: person.id,
      appointmentId: null,
      officeId: input.officeId,
      serviceId: input.serviceId,
      priority: input.priority,
    },
    "checked_in",
  );
  let next: State = { ...s1, seq: s1.seq + 1, visits: [...s1.visits, visit] };
  next = log(next, ctx, "Checked in walk-in", visit.id, officeName(s, input.officeId));
  return { state: next, result: visit };
}

export function markNoShow(s: State, appointmentId: string, ctx: Ctx): Out<boolean> {
  const appt = s.appointments.find((a) => a.id === appointmentId);
  if (!appt || s.visits.some((v) => v.appointmentId === appointmentId))
    return { state: s, result: false };
  const visit = newVisit(
    s,
    ctx,
    {
      token: appt.token,
      personId: appt.personId,
      appointmentId,
      officeId: appt.officeId,
      serviceId: appt.serviceId,
      priority: appt.priority,
    },
    "no_show",
  );
  let next: State = { ...s, seq: s.seq + 1, visits: [...s.visits, visit] };
  next = log(next, ctx, "Marked no-show", appt.ref, officeName(s, appt.officeId));
  return { state: next, result: true };
}

export function startServing(s: State, visitId: string, ctx: Ctx): Out<boolean> {
  const visit = s.visits.find((v) => v.id === visitId);
  if (!visit || visit.status !== "checked_in") return { state: s, result: false };
  let next: State = {
    ...s,
    visits: up(s.visits, visitId, (v) => ({
      ...v,
      status: "being_served",
      servedAt: ctx.now,
      history: [...v.history, { status: "being_served", at: ctx.now, by: ctx.actor }],
    })),
  };
  next = log(next, ctx, "Started serving", visitId, officeName(s, visit.officeId));
  return { state: next, result: true };
}

/** Optional Visit Trail: one "Served" tap per office for multi-office visits. */
export function addTrailStop(
  s: State,
  visitId: string,
  officeId: string,
  outcome: string,
  ctx: Ctx,
): Out<boolean> {
  const visit = s.visits.find((v) => v.id === visitId);
  if (!visit || visit.status === "complete" || visit.status === "no_show")
    return { state: s, result: false };
  const lastStop = visit.trail[visit.trail.length - 1];
  const timeIn = lastStop?.timeOut ?? visit.servedAt ?? visit.checkedInAt ?? ctx.now;
  let next: State = {
    ...s,
    visits: up(s.visits, visitId, (v) => ({
      ...v,
      trail: [
        ...v.trail,
        { officeId, timeIn, timeOut: ctx.now, outcome: outcome.trim() || "Served" },
      ],
    })),
  };
  next = log(next, ctx, "Served at office", visitId, officeName(s, officeId));
  return { state: next, result: true };
}

/** Required explicit tap. Records the visit length and opens the survey. */
export function completeVisit(s: State, visitId: string, ctx: Ctx): Out<boolean> {
  const visit = s.visits.find((v) => v.id === visitId);
  if (!visit || (visit.status !== "checked_in" && visit.status !== "being_served"))
    return { state: s, result: false };
  const minutes = Math.max(1, Math.round((ctx.now - (visit.checkedInAt ?? ctx.now)) / 60000));
  let next: State = {
    ...s,
    visits: up(s.visits, visitId, (v) => ({
      ...v,
      status: "complete",
      servedAt: v.servedAt ?? ctx.now,
      completedAt: ctx.now,
      minutes,
      history: [...v.history, { status: "complete", at: ctx.now, by: ctx.actor }],
    })),
  };
  next = notify(next, ctx, {
    personId: visit.personId,
    channel: "in-app",
    title: "How was your visit?",
    body: `Your service at ${officeName(s, visit.officeId)} is complete. Please answer 3 short questions.`,
  });
  next = log(
    next,
    ctx,
    "Marked service complete",
    visitId,
    `${officeName(s, visit.officeId)} · ${minutes} min`,
  );
  return { state: next, result: true };
}

/* ---------- Scans: movement only, never approval ---------- */

export type ScanHit = { kind: "visit" | "appointment" | "document"; id: string };

/**
 * A scan only records that a code was seen. It never changes a status:
 * approval, completion and release need an explicit tap by authorized staff.
 */
export function recordScan(s: State, token: string, ctx: Ctx): Out<ScanHit | null> {
  const code = token.trim().toUpperCase();
  if (!code) return { state: s, result: null };
  const visit = s.visits.find((v) => v.token === code);
  if (visit)
    return {
      state: log(s, ctx, "Scanned QR", visit.id, "Visit pass seen"),
      result: { kind: "visit", id: visit.id },
    };
  const appt = s.appointments.find((a) => a.token === code);
  if (appt)
    return {
      state: log(s, ctx, "Scanned QR", appt.ref, "Booking seen"),
      result: { kind: "appointment", id: appt.id },
    };
  const doc = s.documents.find((d) => d.token === code || d.tracking === code);
  if (doc) {
    let next: State = {
      ...s,
      documents: up(s.documents, doc.id, (d) => ({
        ...d,
        history: [
          ...d.history,
          {
            at: ctx.now,
            by: ctx.actor,
            action: "Scanned",
            status: d.status,
            officeId: d.officeId,
            remarks: "",
          },
        ],
      })),
    };
    next = log(next, ctx, "Scanned QR", doc.tracking, "Document seen");
    return { state: next, result: { kind: "document", id: doc.id } };
  }
  return { state: s, result: null };
}

/* ---------- Survey: only after service is marked complete ---------- */

export type SurveyGate = "ok" | "not_found" | "not_complete" | "done";

export function surveyGate(s: State, token: string): { gate: SurveyGate; visit: Visit | null } {
  const code = token.trim().toUpperCase();
  const visit = s.visits.find((v) => v.token === code) ?? null;
  if (!visit) return { gate: "not_found", visit: null };
  if (visit.status !== "complete") return { gate: "not_complete", visit };
  if (visit.surveyDone) return { gate: "done", visit };
  return { gate: "ok", visit };
}

export interface SurveyInput {
  token: string;
  rating: number;
  ccAware: boolean;
  comment: string;
}

export function submitSurvey(s: State, input: SurveyInput, ctx: Ctx): Out<SurveyGate> {
  const { gate, visit } = surveyGate(s, input.token);
  if (gate !== "ok" || !visit) return { state: s, result: gate };
  const rating = Math.min(5, Math.max(1, Math.round(input.rating)));
  const surveyId = `s${s.seq}`;
  let next: State = {
    ...s,
    seq: s.seq + 1,
    surveys: [
      ...s.surveys,
      {
        id: surveyId,
        visitId: visit.id,
        officeId: visit.officeId,
        rating,
        ccAware: input.ccAware,
        comment: input.comment.trim(),
        at: ctx.now,
      },
    ],
    visits: up(s.visits, visit.id, (v) => ({ ...v, surveyDone: true })),
  };
  // A low rating (1 or 2) becomes a follow-up task for the office head.
  if (rating <= 2) {
    next = {
      ...next,
      seq: next.seq + 1,
      tasks: [
        {
          id: `t${next.seq}`,
          surveyId,
          officeId: visit.officeId,
          said: input.comment.trim() || "Low rating with no comment.",
          did: "",
          open: true,
          at: ctx.now,
        },
        ...next.tasks,
      ],
    };
  }
  next = log(
    next,
    ctx,
    "Survey answered",
    visit.id,
    `${officeName(s, visit.officeId)} · rating ${rating}`,
  );
  return { state: next, result: "ok" };
}

export function resolveTask(s: State, id: string, did: string, ctx: Ctx): Out<boolean> {
  if (!did.trim()) return { state: s, result: false };
  const next: State = {
    ...s,
    tasks: up(s.tasks, id, (t) => ({ ...t, did: did.trim(), open: false })),
  };
  return { state: log(next, ctx, "Closed follow-up task", id, did.trim()), result: true };
}

/* ---------- Documents: chain of custody ---------- */

export interface SubmitDocInput {
  name: string;
  phone: string;
  email: string;
  subject: string;
  fileName: string;
}

export function trackingNumber(year: number, seq: number) {
  return `SDOC-${year}-IN-${String(seq).padStart(6, "0")}`;
}

export function submitDocument(s: State, input: SubmitDocInput, ctx: Ctx): Out<Doc | null> {
  if (!input.name.trim() || !input.subject.trim() || (!input.phone.trim() && !input.email.trim()))
    return { state: s, result: null };
  const [s1, person] = upsertPerson(s, input.name, input.phone, input.email, null, ctx.accountId);
  const doc: Doc = {
    id: `d${s1.seq}`,
    tracking: trackingNumber(new Date(ctx.now + 28800000).getUTCFullYear(), s1.docSeq),
    token: ctx.token,
    personId: person.id,
    fileName: input.fileName.trim(),
    type: "",
    source: "",
    subject: input.subject.trim(),
    urgency: "Routine",
    dueDate: null,
    encoded: false,
    status: "Received",
    officeId: RECORDS_OFFICE,
    history: [
      {
        at: ctx.now,
        by: ctx.actor,
        action: "Submitted",
        status: "Received",
        officeId: RECORDS_OFFICE,
        remarks: "",
      },
    ],
    createdAt: ctx.now,
  };
  let next: State = {
    ...s1,
    seq: s1.seq + 1,
    docSeq: s1.docSeq + 1,
    documents: [doc, ...s1.documents],
  };
  next = log(next, ctx, "Document submitted", doc.tracking, "Received at Records");
  return { state: next, result: doc };
}

export interface EncodeInput {
  type: string;
  source: string;
  subject: string;
  urgency: Urgency;
  dueDate: string;
  toOfficeId: string;
}

/** Records Officer encodes the details and routes the document: an explicit tap. */
export function encodeDocument(s: State, id: string, input: EncodeInput, ctx: Ctx): Out<boolean> {
  const doc = s.documents.find((d) => d.id === id);
  if (
    !doc ||
    doc.status !== "Received" ||
    !input.type.trim() ||
    !input.subject.trim() ||
    !input.toOfficeId
  )
    return { state: s, result: false };
  let next: State = {
    ...s,
    documents: up(s.documents, id, (d) => ({
      ...d,
      type: input.type.trim(),
      source: input.source.trim(),
      subject: input.subject.trim(),
      urgency: input.urgency,
      dueDate: input.dueDate || null,
      encoded: true,
      status: "In Transit",
      officeId: input.toOfficeId,
      history: [
        ...d.history,
        {
          at: ctx.now,
          by: ctx.actor,
          action: `Routed to ${officeName(s, input.toOfficeId)}`,
          status: "In Transit",
          officeId: input.toOfficeId,
          remarks: "",
        },
      ],
    })),
  };
  next = log(
    next,
    ctx,
    "Encoded and routed document",
    doc.tracking,
    officeName(s, input.toOfficeId),
  );
  return { state: next, result: true };
}

export type DocAction =
  "receive" | "forward" | "hold" | "resume" | "complete" | "ready" | "release" | "archive";

export const DOC_FLOW: Record<DocAction, { from: DocStatus[]; to: DocStatus; label: string }> = {
  receive: { from: ["In Transit"], to: "For Action", label: "Received by office" },
  forward: { from: ["For Action", "On Hold"], to: "In Transit", label: "Forwarded" },
  hold: { from: ["For Action"], to: "On Hold", label: "Placed on hold" },
  resume: { from: ["On Hold"], to: "For Action", label: "Resumed" },
  complete: { from: ["For Action"], to: "Completed", label: "Action completed" },
  ready: { from: ["Completed"], to: "Ready for pickup", label: "Marked ready for pickup" },
  release: { from: ["Ready for pickup"], to: "Released", label: "Released to owner" },
  archive: { from: ["Released", "Completed"], to: "Archived", label: "Archived" },
};

export const canDoc = (doc: Doc, action: DocAction) => DOC_FLOW[action].from.includes(doc.status);

export function docAction(
  s: State,
  id: string,
  action: DocAction,
  opts: { toOfficeId: string | null; remarks: string },
  ctx: Ctx,
): Out<boolean> {
  const doc = s.documents.find((d) => d.id === id);
  if (!doc || !canDoc(doc, action)) return { state: s, result: false };
  if (action === "forward" && (!opts.toOfficeId || opts.toOfficeId === doc.officeId))
    return { state: s, result: false };
  const flow = DOC_FLOW[action];
  const officeId =
    action === "forward" && opts.toOfficeId
      ? opts.toOfficeId
      : action === "complete" || action === "ready" || action === "release" || action === "archive"
        ? RECORDS_OFFICE
        : doc.officeId;
  const label = action === "forward" ? `Forwarded to ${officeName(s, officeId)}` : flow.label;
  let next: State = {
    ...s,
    documents: up(s.documents, id, (d) => ({
      ...d,
      status: flow.to,
      officeId,
      history: [
        ...d.history,
        {
          at: ctx.now,
          by: ctx.actor,
          action: label,
          status: flow.to,
          officeId,
          remarks: opts.remarks.trim(),
        },
      ],
    })),
  };
  if (action === "ready") {
    const body = `Document ${doc.tracking} is ready for pickup at the Records Section. Bring a valid ID.`;
    next = notify(next, ctx, {
      personId: doc.personId,
      channel: "in-app",
      title: "Ready for pickup",
      body,
    });
    if (flags.mockSms)
      next = notify(next, ctx, {
        personId: doc.personId,
        channel: "sms",
        title: "Ready for pickup",
        body: `SDO Calapan: ${body}`,
      });
  }
  next = log(next, ctx, label, doc.tracking, flow.to);
  return { state: next, result: true };
}

export interface PublicTrack {
  tracking: string;
  status: DocStatus;
  office: string;
  updatedAt: number;
}

/** What the public may see: status and current office only, never the content. */
export function publicTrack(s: State, query: string): PublicTrack | null {
  const q = query.trim().toUpperCase();
  if (!q) return null;
  const doc = s.documents.find((d) => d.tracking === q || d.token === q);
  if (!doc) return null;
  const last = doc.history[doc.history.length - 1];
  return {
    tracking: doc.tracking,
    status: doc.status,
    office: officeName(s, doc.officeId),
    updatedAt: last?.at ?? doc.createdAt,
  };
}

export function isOverdue(doc: Doc, today: string) {
  return doc.dueDate !== null && doc.dueDate < today && isPending(doc);
}
export const isPending = (doc: Doc) =>
  doc.status === "Received" ||
  doc.status === "In Transit" ||
  doc.status === "For Action" ||
  doc.status === "On Hold";

/* ---------- Partners: nothing is public until approved ---------- */

export interface ProposeInput {
  name: string;
  sector: string;
  project: string;
  received: string;
  contact: string;
}

export function proposePartner(s: State, input: ProposeInput, ctx: Ctx): Out<boolean> {
  if (!input.name.trim() || !input.project.trim()) return { state: s, result: false };
  const partner: Partner = {
    id: `pt${s.seq}`,
    name: input.name.trim(),
    sector: input.sector.trim() || "Other",
    project: input.project.trim(),
    received: input.received.trim(),
    provided: "",
    contact: input.contact.trim(),
    approved: false,
    isPublic: false,
  };
  const next: State = { ...s, seq: s.seq + 1, partners: [...s.partners, partner] };
  return {
    state: log(next, ctx, "Collaboration proposed", partner.id, partner.name),
    result: true,
  };
}

export function approvePartner(s: State, id: string, ctx: Ctx): Out<boolean> {
  const next: State = { ...s, partners: up(s.partners, id, (p) => ({ ...p, approved: true })) };
  return {
    state: log(next, ctx, "Approved partner item", id, "Still private until switched to public"),
    result: true,
  };
}

export function setPartnerPublic(s: State, id: string, isPublic: boolean, ctx: Ctx): Out<boolean> {
  const partner = s.partners.find((p) => p.id === id);
  if (!partner || (isPublic && !partner.approved)) return { state: s, result: false };
  const next: State = { ...s, partners: up(s.partners, id, (p) => ({ ...p, isPublic })) };
  return {
    state: log(
      next,
      ctx,
      isPublic ? "Made partner item public" : "Made partner item private",
      id,
      partner.name,
    ),
    result: true,
  };
}

export const publicPartners = (s: State) => s.partners.filter((p) => p.approved && p.isPublic);

/* ---------- Admin: catalog, holidays, notifications ---------- */

export function updateOffice(
  s: State,
  id: string,
  patch: Partial<Pick<Office, "head" | "open" | "close" | "phone">>,
  ctx: Ctx,
): Out<boolean> {
  const next: State = { ...s, offices: up(s.offices, id, (o) => ({ ...o, ...patch })) };
  return {
    state: log(next, ctx, "Edited office", id, Object.keys(patch).join(", ")),
    result: true,
  };
}

export function addService(
  s: State,
  officeId: string,
  name: string,
  minutes: number,
  ctx: Ctx,
): Out<boolean> {
  if (!name.trim()) return { state: s, result: false };
  const service: Service = {
    id: `svc${s.seq}`,
    name: name.trim(),
    minutes,
    requirements: ["Valid ID"],
    keywords: name.toLowerCase().split(/\s+/),
  };
  const next: State = {
    ...s,
    seq: s.seq + 1,
    offices: up(s.offices, officeId, (o) => ({ ...o, services: [...o.services, service] })),
  };
  return { state: log(next, ctx, "Added service", officeId, service.name), result: true };
}

export function removeService(
  s: State,
  officeId: string,
  serviceId: string,
  ctx: Ctx,
): Out<boolean> {
  const next: State = {
    ...s,
    offices: up(s.offices, officeId, (o) => ({
      ...o,
      services: o.services.filter((x) => x.id !== serviceId),
    })),
  };
  return { state: log(next, ctx, "Removed service", officeId, serviceId), result: true };
}

export function addHoliday(s: State, holiday: Holiday, ctx: Ctx): Out<boolean> {
  if (!holiday.date || !holiday.name.trim() || s.holidays.some((h) => h.date === holiday.date))
    return { state: s, result: false };
  const next: State = {
    ...s,
    holidays: [...s.holidays, holiday].sort((a, b) => a.date.localeCompare(b.date)),
  };
  return { state: log(next, ctx, "Added blackout date", holiday.date, holiday.name), result: true };
}

export function removeHoliday(s: State, date: string, ctx: Ctx): Out<boolean> {
  const next: State = { ...s, holidays: s.holidays.filter((h) => h.date !== date) };
  return { state: log(next, ctx, "Removed blackout date", date, ""), result: true };
}

export function addOffice(s: State, office: Office, ctx: Ctx): Out<boolean> {
  return {
    state: log(
      { ...s, offices: [...s.offices, office] },
      ctx,
      "Created office",
      office.id,
      office.name,
    ),
    result: true,
  };
}
export function markRead(s: State, personId: string): Out<boolean> {
  return {
    state: {
      ...s,
      notifications: s.notifications.map((n) =>
        n.personId === personId ? { ...n, read: true } : n,
      ),
    },
    result: true,
  };
}

/* ---------- Dashboard numbers ---------- */

export function metrics(s: State, now: number) {
  const today = ymd(new Date(now));
  const pending = s.documents.filter(isPending);
  const visitsToday = s.visits.filter((v) => v.date === today && v.status !== "no_show");
  const waits = s.visits
    .filter((v) => v.servedAt !== null && v.checkedInAt !== null)
    .map((v) => ((v.servedAt ?? 0) - (v.checkedInAt ?? 0)) / 60000);
  const avgWait = waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length) : 0;
  const busiest = s.offices
    .map((o) => ({
      id: o.id,
      name: o.name,
      count:
        s.visits.filter((v) => v.officeId === o.id && v.status !== "no_show").length +
        s.appointments.filter(
          (a) =>
            a.officeId === o.id &&
            a.date >= today &&
            a.status !== "declined" &&
            !s.visits.some((v) => v.appointmentId === a.id),
        ).length,
    }))
    .sort((a, b) => b.count - a.count);
  const peak = Array.from({ length: 9 }, (_, i) => {
    const hour = 8 + i;
    const count =
      s.visits.filter((v) => v.checkedInAt !== null && new Date(v.checkedInAt).getHours() === hour)
        .length +
      s.appointments.filter(
        (a) =>
          !s.visits.some((v) => v.appointmentId === a.id) &&
          a.status !== "declined" &&
          Math.floor(toMinutes(a.time) / 60) === hour,
      ).length;
    return { hour, count };
  });
  const satisfaction = s.offices
    .map((o) => {
      const list = s.surveys.filter((x) => x.officeId === o.id);
      return {
        id: o.id,
        name: o.name,
        count: list.length,
        score: list.length ? list.reduce((a, b) => a + b.rating, 0) / list.length : 0,
      };
    })
    .filter((x) => x.count > 0)
    .sort((a, b) => b.score - a.score);
  const overall = s.surveys.length
    ? s.surveys.reduce((a, b) => a + b.rating, 0) / s.surveys.length
    : 0;
  return {
    pendingDocs: pending.length,
    overdueDocs: pending.filter((d) => isOverdue(d, today)).length,
    visitorsToday: visitsToday.length,
    appointmentsToday: s.appointments.filter((a) => a.date === today && a.status !== "declined")
      .length,
    upcoming: s.appointments.filter((a) => a.date > today && a.status !== "declined").length,
    avgWait,
    busiest,
    peak,
    satisfaction,
    overall,
    ccAware: s.surveys.length
      ? Math.round((s.surveys.filter((x) => x.ccAware).length / s.surveys.length) * 100)
      : 0,
    openTasks: s.tasks.filter((t) => t.open).length,
    partners: {
      approved: s.partners.filter((p) => p.approved).length,
      shown: s.partners.filter((p) => p.approved && p.isPublic).length,
      proposed: s.partners.filter((p) => !p.approved).length,
    },
  };
}

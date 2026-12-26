import * as A from "../../../src/lib/actions.ts";
import type { State, Role } from "../../../src/lib/types.ts";

export type Access = {
  role: Role;
  officeId: string | null;
  email: string | null;
  revision: number;
  state: State;
};
export function visible({ state: s, role, officeId }: Access, uid: string | null): State {
  if (role === "admin") return s;
  const mine = s.people.find((p) => uid && p.accountId === uid)?.id ?? null;
  const visitor = (r: { personId: string; officeId: string }) =>
    role === "frontdesk" ||
    (role === "staff" && r.officeId === officeId) ||
    (role === "public" && r.personId === mine);
  const visits = s.visits.filter(visitor),
    appointments = s.appointments.filter(visitor);
  const documents = s.documents
    .filter(
      (d) =>
        role === "records" ||
        (role === "staff" && d.officeId === officeId) ||
        (role === "public" && d.personId === mine),
    )
    .map((d) =>
      role === "public"
        ? { ...d, source: "", history: d.history.map((h) => ({ ...h, remarks: "", by: "" })) }
        : d,
    );
  const ids = new Set([...appointments, ...visits, ...documents].map((x) => x.personId));
  return {
    offices: s.offices,
    holidays: s.holidays,
    visits: role === "public" ? visits.map((v) => ({ ...v, trail: [], history: [] })) : visits,
    appointments,
    documents,
    people: s.people
      .filter((p) => ids.has(p.id) || (role === "public" && p.id === mine))
      .map(({ accountId, ...p }) => p),
    occupied:
      role === "public"
        ? s.appointments
            .filter(
              (a) =>
                a.status !== "declined" &&
                a.date >= new Date(Date.now() + 28800000).toISOString().slice(0, 10),
            )
            .map((a) => [a.officeId, a.date, a.time].join("|"))
        : [],
    partners: s.partners
      .filter((p) => p.approved && p.isPublic)
      .map((p) => ({ ...p, contact: "" })),
    notifications: s.notifications.filter((n) => role === "public" && n.personId === mine),
    surveys: [],
    tasks: [],
    audit: [],
    seq: 0,
    apptSeq: 0,
    docSeq: 0,
  };
}
function check(ok: unknown): asserts ok {
  if (!ok) throw new Error("Denied");
}
const priority = ["none", "senior", "pwd", "pregnant"];
const time = /^([01]\d|2[0-3]):[0-5]\d$/;
const date = /^\d{4}-\d\d-\d\d$/;
export function execute(
  access: Access,
  uid: string,
  cmd: string,
  args: any[],
  file?: { path: string; name: string },
) {
  const { role, officeId, state: s } = access;
  const view = visible(access, uid);
  const ctx: A.Ctx = {
    actor: role + " · " + uid,
    accountId: role === "public" ? uid : null,
    now: Date.now(),
    token: crypto.randomUUID().toUpperCase(),
  };
  const [x, y, z] = args;
  const office = (id: string) => s.offices.find((o) => o.id === id);
  const appt = () => check(view.appointments.some((a) => a.id === x));
  const visit = () => check(view.visits.some((v) => v.id === x));
  const doc = () => check(view.documents.some((d) => d.id === x));
  const visits = ["frontdesk", "staff", "admin"].includes(role);
  const records = ["records", "admin"].includes(role);
  const admin = role === "admin";
  const client = role === "public";
  const fields = (o: any, ...keys: string[]) =>
    check(o && keys.every((k) => typeof o[k] === "string" && o[k].length <= 2000));
  switch (cmd) {
    case "bookAppointment":
      if (client && x.consent !== true)
        return { state: s, result: { ok: false, reason: "consent" } };
      check(
        client &&
          priority.includes(x.priority) &&
          date.test(x.date) &&
          time.test(x.time) &&
          A.serviceOf(s, x.officeId, x.serviceId),
      );
      fields(x, "name", "phone", "date", "time");
      return A.bookAppointment(s, { ...x, email: access.email! }, ctx);
    case "submitDocument": {
      check(client || records);
      fields(x, "name", "phone", "subject", "email");
      const out = A.submitDocument(
        s,
        { ...x, email: client ? access.email! : x.email, fileName: file?.name ?? "" },
        ctx,
      );
      if (out.result && file) out.result.filePath = file.path;
      return out;
    }
    case "markRead":
      check(client && s.people.some((p) => p.accountId === uid && p.id === x));
      return A.markRead(s, x);
    case "submitSurvey":
      check(
        client &&
          Number.isInteger(x.rating) &&
          x.rating >= 1 &&
          x.rating <= 5 &&
          typeof x.ccAware === "boolean",
      );
      fields(x, "comment", "token");
      return A.submitSurvey(s, x, ctx);
    case "proposePartner":
      check(client);
      fields(x, "name", "sector", "contact", "project", "received");
      return A.proposePartner(s, x, ctx);
    case "checkInWalkIn":
      check(
        visits &&
          office(x.officeId) &&
          (role !== "staff" || officeId === x.officeId) &&
          priority.includes(x.priority) &&
          (!x.serviceId || A.serviceOf(s, x.officeId, x.serviceId)),
      );
      fields(x, "name", "phone");
      return A.checkInWalkIn(s, x, ctx);
    case "checkInAppointment":
      check(visits && priority.includes(y));
      appt();
      return A.checkInAppointment(s, x, y, ctx);
    case "setAppointmentStatus":
      check(visits && ["confirmed", "declined"].includes(y));
      appt();
      return A.setAppointmentStatus(s, x, y, ctx);
    case "rescheduleAppointment":
      check(visits && typeof y === "string" && date.test(y) && time.test(z));
      appt();
      return A.rescheduleAppointment(s, x, y, z, ctx);
    case "markNoShow":
      check(visits);
      appt();
      return A.markNoShow(s, x, ctx);
    case "startServing":
      check(visits);
      visit();
      return A.startServing(s, x, ctx);
    case "completeVisit":
      check(visits);
      visit();
      return A.completeVisit(s, x, ctx);
    case "addTrailStop":
      check(visits && office(y) && typeof z === "string");
      visit();
      return A.addTrailStop(s, x, y, z, ctx);
    case "recordScan":
      check(!client && A.recordScan(view, x, ctx).result);
      return A.recordScan(s, x, ctx);
    case "encodeDocument":
      check(records && office(y.toOfficeId) && ["Routine", "Urgent", "Rush"].includes(y.urgency));
      fields(y, "type", "source", "subject", "dueDate");
      doc();
      return A.encodeDocument(s, x, y, ctx);
    case "docAction":
      check(typeof y === "string");
      check(
        (records && Object.hasOwn(A.DOC_FLOW, y)) ||
          (role === "staff" && ["receive", "forward", "hold", "resume", "complete"].includes(y)),
      );
      doc();
      fields(z, "remarks");
      check(y !== "forward" || office(z.toOfficeId));
      return A.docAction(s, x, y as A.DocAction, z, ctx);
  }
  check(admin);
  switch (cmd) {
    case "approvePartner":
      return A.approvePartner(s, x, ctx);
    case "setPartnerPublic":
      return A.setPartnerPublic(s, x, y, ctx);
    case "resolveTask":
      return A.resolveTask(s, x, y, ctx);
    case "addOffice":
      check(!office(x.id) && time.test(x.open) && time.test(x.close) && Array.isArray(x.services));
      return A.addOffice(s, x, ctx);
    case "updateOffice":
      check(
        Object.keys(y).every(
          (k) =>
            ["open", "close", "phone", "head"].includes(k) &&
            typeof y[k] === "string" &&
            (!["open", "close"].includes(k) || time.test(y[k])),
        ),
      );
      return A.updateOffice(s, x, y, ctx);
    case "addService":
      return A.addService(s, x, y, z, ctx);
    case "removeService":
      return A.removeService(s, x, y, ctx);
    case "addHoliday":
      return A.addHoliday(s, x, ctx);
    case "removeHoliday":
      return A.removeHoliday(s, x, ctx);
    default:
      throw new Error("Denied");
  }
}

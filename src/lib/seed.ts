import { addDays, at, parseYmd, ymd } from "./dates";
import { tokenFrom } from "./qr";
import type {
  Appointment,
  Doc,
  DocEvent,
  DocStatus,
  Holiday,
  Notice,
  Office,
  Partner,
  Person,
  Priority,
  State,
  Survey,
  Task,
  Urgency,
  Visit,
  VisitStatus,
} from "./types";

/** Small seeded generator so the dummy data is the same on every load. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function holidaysFor(year: number): Holiday[] {
  const list: [string, string][] = [
    ["01-01", "New Year's Day"],
    ["04-09", "Araw ng Kagitingan"],
    ["05-01", "Labor Day"],
    ["06-12", "Independence Day"],
    ["08-21", "Ninoy Aquino Day"],
    ["11-01", "All Saints' Day"],
    ["11-30", "Bonifacio Day"],
    ["12-08", "Immaculate Conception"],
    ["12-24", "Christmas Eve"],
    ["12-25", "Christmas Day"],
    ["12-30", "Rizal Day"],
    ["12-31", "Last Day of the Year"],
  ];
  return list.map(([md, name]) => ({ date: `${year}-${md}`, name }));
}

const svc = (
  id: string,
  name: string,
  minutes: number,
  requirements: string[],
  keywords: string[],
) => ({ id, name, minutes, requirements, keywords });

/** All office details are invented for the demo. */
export const OFFICES: Office[] = [
  {
    id: "records",
    name: "Records Section",
    floor: 1,
    room: "101",
    head: "Ms. Lorna Dimaculangan",
    open: "08:00",
    close: "17:00",
    phone: "Local 101",
    email: "records@sdo-calapan.example",
    map: { x: 10, y: 10, w: 120, h: 95 },
    way: "Turn left at the Front Desk. Records is the first door on your left.",
    services: [
      svc(
        "service-record",
        "Request a service record",
        20,
        ["Valid ID", "Request form"],
        ["service record", "record", "serbisyo"],
      ),
      svc(
        "ctc",
        "Certified true copy of a document",
        15,
        ["Valid ID", "Original document"],
        ["certified", "true copy", "ctc", "form 137", "diploma", "kopya"],
      ),
      svc(
        "doc-receive",
        "Submit or pick up a document",
        10,
        ["Tracking number or valid ID"],
        ["submit", "pick up", "pickup", "release", "ipasa", "kunin"],
      ),
    ],
  },
  {
    id: "cashier",
    name: "Cashier",
    floor: 1,
    room: "102",
    head: "Mr. Dennis Malaluan",
    open: "08:00",
    close: "16:00",
    phone: "Local 102",
    email: "cashier@sdo-calapan.example",
    map: { x: 140, y: 10, w: 120, h: 95 },
    way: "Go straight past the Front Desk. The Cashier window is right across the corridor.",
    services: [
      svc("pay-fee", "Pay a fee", 10, ["Order of payment"], ["pay", "fee", "bayad", "payment"]),
      svc(
        "claim-check",
        "Claim a check",
        15,
        ["Valid ID", "Authorization letter if representative"],
        ["check", "cheque", "claim", "salary", "sweldo"],
      ),
    ],
  },
  {
    id: "personnel",
    name: "Personnel Section",
    floor: 1,
    room: "103",
    head: "Ms. Carmela Atienza",
    open: "08:00",
    close: "17:00",
    phone: "Local 103",
    email: "personnel@sdo-calapan.example",
    map: { x: 270, y: 10, w: 120, h: 95 },
    way: "Turn right at the Front Desk. Personnel is the first door on your left.",
    services: [
      svc(
        "leave",
        "File a leave application",
        15,
        ["Leave form (Form 6)", "Supporting papers"],
        ["leave", "bakasyon", "maternity", "sick"],
      ),
      svc(
        "coe",
        "Certificate of employment",
        15,
        ["Valid ID", "Request form"],
        ["certificate of employment", "coe", "employment", "sertipiko"],
      ),
      svc(
        "hiring",
        "Teacher application and ranking",
        30,
        ["Application folder", "PRC ID"],
        ["apply", "application", "ranking", "teacher", "trabaho", "job", "hiring"],
      ),
    ],
  },
  {
    id: "supply",
    name: "Supply Unit",
    floor: 1,
    room: "104",
    head: "Mr. Arnel Magsino",
    open: "08:00",
    close: "17:00",
    phone: "Local 104",
    email: "supply@sdo-calapan.example",
    map: { x: 10, y: 155, w: 120, h: 95 },
    way: "Turn left at the Front Desk. Supply is the first door on your right.",
    services: [
      svc(
        "property-clearance",
        "Property clearance",
        20,
        ["Clearance form", "Property card"],
        ["clearance", "property"],
      ),
      svc(
        "supplies",
        "Request or receive supplies",
        20,
        ["Approved requisition slip"],
        ["supplies", "supply", "requisition", "delivery"],
      ),
    ],
  },
  {
    id: "ict",
    name: "ICT Unit",
    floor: 1,
    room: "105",
    head: "Mr. Jerome Abrenica",
    open: "08:00",
    close: "17:00",
    phone: "Local 105",
    email: "ict@sdo-calapan.example",
    map: { x: 270, y: 155, w: 120, h: 95 },
    way: "Turn right at the Front Desk. ICT is the first door on your right, beside the stairs.",
    services: [
      svc(
        "email-reset",
        "DepEd email or password reset",
        10,
        ["DepEd ID or valid ID"],
        ["email", "password", "account", "reset"],
      ),
      svc(
        "lis",
        "LIS and EBEIS support",
        20,
        ["School ID number"],
        ["lis", "ebeis", "enrolment system"],
      ),
    ],
  },
  {
    id: "accounting",
    name: "Accounting Section",
    floor: 2,
    room: "201",
    head: "Ms. Rowena Garing",
    open: "08:00",
    close: "17:00",
    phone: "Local 201",
    email: "accounting@sdo-calapan.example",
    map: { x: 10, y: 10, w: 120, h: 95 },
    way: "From the stairs, walk to the far end of the corridor. Accounting is the last door on your right.",
    services: [
      svc(
        "loan-cert",
        "Loan or remittance certification",
        20,
        ["Valid ID", "Latest payslip"],
        ["loan", "gsis", "pag-ibig", "remittance", "utang", "certification"],
      ),
      svc(
        "voucher",
        "Follow up a disbursement voucher",
        15,
        ["Voucher or tracking number"],
        ["voucher", "disbursement", "reimbursement"],
      ),
    ],
  },
  {
    id: "legal",
    name: "Legal Unit",
    floor: 2,
    room: "202",
    head: "Atty. Noel Villareal",
    open: "08:00",
    close: "17:00",
    phone: "Local 202",
    email: "legal@sdo-calapan.example",
    map: { x: 140, y: 10, w: 120, h: 95 },
    way: "From the stairs, walk along the corridor. Legal is the second door on your right.",
    services: [
      svc(
        "complaint",
        "File a complaint",
        30,
        ["Written complaint", "Valid ID"],
        ["complaint", "reklamo", "case"],
      ),
      svc(
        "no-pending",
        "Certificate of no pending case",
        15,
        ["Valid ID", "Request form"],
        ["no pending case", "pending", "legal clearance"],
      ),
    ],
  },
  {
    id: "sds",
    name: "SDS/ASDS Office",
    floor: 2,
    room: "203",
    head: "Dr. Susana Bautista (SDS)",
    open: "09:00",
    close: "16:00",
    phone: "Local 203",
    email: "sds@sdo-calapan.example",
    map: { x: 270, y: 10, w: 120, h: 95 },
    way: "At the top of the stairs, the SDS/ASDS Office is the first door on your right.",
    services: [
      svc(
        "meet-sds",
        "Meet the Superintendent",
        30,
        ["Letter of request"],
        ["superintendent", "sds", "asds", "meeting"],
      ),
      svc(
        "endorsement",
        "Request an endorsement",
        20,
        ["Letter of request"],
        ["endorsement", "endorse", "indorsement"],
      ),
    ],
  },
  {
    id: "sgod",
    name: "SGOD",
    floor: 2,
    room: "204",
    head: "Dr. Efren Marasigan",
    open: "08:00",
    close: "17:00",
    phone: "Local 204",
    email: "sgod@sdo-calapan.example",
    map: { x: 10, y: 155, w: 120, h: 95 },
    way: "From the stairs, walk to the far end of the corridor. SGOD is the last door on your left.",
    services: [
      svc(
        "school-permit",
        "Private school permit",
        30,
        ["Application letter", "School documents"],
        ["permit", "private school", "recognition"],
      ),
      svc(
        "partnership",
        "Partnerships and Brigada Eskwela",
        20,
        ["Letter of intent"],
        ["partner", "partnership", "brigada", "donation", "donate", "adopt"],
      ),
    ],
  },
  {
    id: "cid",
    name: "CID",
    floor: 2,
    room: "205",
    head: "Dr. Maricel Hernandez",
    open: "08:00",
    close: "17:00",
    phone: "Local 205",
    email: "cid@sdo-calapan.example",
    map: { x: 270, y: 155, w: 120, h: 95 },
    way: "At the top of the stairs, CID is the first door on your left.",
    services: [
      svc(
        "als",
        "ALS enrolment and records",
        20,
        ["Birth certificate", "Valid ID"],
        ["als", "alternative learning", "enrol", "enroll"],
      ),
      svc(
        "learning-resources",
        "Learning resources and curriculum",
        20,
        ["Letter of request"],
        ["module", "learning resource", "curriculum", "lrmds"],
      ),
    ],
  },
];

const NAMES = [
  "Maria Santos",
  "Jose Dela Cruz",
  "Ana Reyes",
  "Ramon Garcia",
  "Liza Mendoza",
  "Carlo Bautista",
  "Nena Villanueva",
  "Paolo Aquino",
  "Grace Navarro",
  "Tomas Ramos",
  "Ines Castillo",
  "Rico Flores",
];

const COMMENTS = [
  "Fast and friendly service.",
  "Staff explained the requirements clearly.",
  "Waited a bit but was helped well.",
  "Thank you for the assistance!",
  "",
  "",
  "Signage could be clearer.",
  "Very organized.",
];
const LOW_COMMENTS = [
  "I waited more than an hour before being called.",
  "I was sent to two offices before someone could help.",
  "The requirements list was different from what I was told.",
  "No one was at the window during office hours.",
];

const DOC_SUBJECTS: [string, string][] = [
  ["Request", "Request for service record"],
  ["Application", "Application for leave of absence"],
  ["Memorandum", "Division memorandum for routing"],
  ["Endorsement", "Endorsement of school permit renewal"],
  ["Voucher", "Disbursement voucher for travel"],
  ["Report", "Monthly enrolment report"],
  ["Request", "Request for certificate of employment"],
  ["Complaint", "Letter of complaint for review"],
  ["Application", "Application for transfer of station"],
  ["Request", "Request for learning materials"],
];

export const RECORDS_OFFICE = "records";

export function seed(nowDate: Date): State {
  const r = rng(20260117);
  const tok = () => tokenFrom(r);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(r() * list.length)] as T;
  const today = ymd(nowDate);
  const year = nowDate.getFullYear();
  const holidays = [...holidaysFor(year), ...holidaysFor(year + 1)];
  const closed = (d: string) => {
    const dow = parseYmd(d).getDay();
    return dow === 0 || dow === 6 || holidays.some((h) => h.date === d);
  };
  /** The n-th open day after today (n > 0) or before today (n < 0). */
  const openDay = (n: number) => {
    let d = today;
    let left = Math.abs(n);
    while (left > 0) {
      d = addDays(d, n > 0 ? 1 : -1);
      if (!closed(d)) left--;
    }
    return d;
  };

  const people: Person[] = NAMES.map((name, i) => ({
    id: `p${i + 1}`,
    name,
    phone: `0917 555 01${String(i + 10)}`,
    email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`,
    registered: i === 0,
    lastOfficeId: null,
  }));
  const P = (i: number) => `p${i}`;

  // 15 appointments: 7 today, 5 upcoming, 3 past.
  const apptRows: [number, string, string, string, string, Appointment["status"], Priority][] = [
    [1, "records", "service-record", today, "09:00", "confirmed", "none"],
    [2, "cashier", "claim-check", today, "09:30", "confirmed", "none"],
    [3, "personnel", "coe", today, "10:00", "confirmed", "senior"],
    [4, "accounting", "loan-cert", today, "10:30", "confirmed", "none"],
    [5, "ict", "email-reset", today, "11:00", "pending", "none"],
    [6, "legal", "no-pending", today, "13:30", "pending", "none"],
    [7, "sgod", "partnership", today, "08:00", "confirmed", "none"],
    [1, "personnel", "leave", openDay(1), "09:00", "confirmed", "none"],
    [8, "records", "ctc", openDay(1), "10:00", "pending", "pregnant"],
    [9, "cid", "als", openDay(2), "14:00", "pending", "none"],
    [10, "personnel", "hiring", openDay(2), "09:30", "confirmed", "none"],
    [11, "supply", "property-clearance", openDay(3), "13:00", "pending", "pwd"],
    [12, "records", "service-record", openDay(-1), "09:00", "confirmed", "none"],
    [2, "cashier", "pay-fee", openDay(-2), "10:00", "confirmed", "none"],
    [5, "personnel", "coe", openDay(-3), "14:00", "confirmed", "senior"],
  ];
  const appointments: Appointment[] = apptRows.map(
    ([p, officeId, serviceId, date, time, status, priority], i) => ({
      id: `ap${i + 1}`,
      ref: `APT-${String(i + 1).padStart(4, "0")}`,
      token: tok(),
      personId: P(p),
      officeId,
      serviceId,
      date,
      time,
      status,
      priority,
      createdAt: at(addDays(date, -2), "15:00"),
    }),
  );
  for (const a of appointments) {
    const person = people.find((x) => x.id === a.personId);
    if (person) person.lastOfficeId = a.officeId;
  }

  // 12 visits: 7 today in every state, 5 on earlier days.
  type VisitRow = {
    appt: number | null;
    person: number;
    office: string;
    service: string | null;
    date: string;
    status: VisitStatus;
    inAt: string;
    serveAt: string | null;
    doneAt: string | null;
    priority: Priority;
    survey: boolean;
    trail?: [string, string, string, string][];
  };
  const visitRows: VisitRow[] = [
    {
      appt: 2,
      person: 2,
      office: "cashier",
      service: "claim-check",
      date: today,
      status: "checked_in",
      inAt: "09:20",
      serveAt: null,
      doneAt: null,
      priority: "none",
      survey: false,
    },
    {
      appt: 3,
      person: 3,
      office: "personnel",
      service: "coe",
      date: today,
      status: "being_served",
      inAt: "09:45",
      serveAt: "09:55",
      doneAt: null,
      priority: "senior",
      survey: false,
    },
    {
      appt: 4,
      person: 4,
      office: "accounting",
      service: "loan-cert",
      date: today,
      status: "complete",
      inAt: "10:15",
      serveAt: "10:32",
      doneAt: "10:58",
      priority: "none",
      survey: false,
    },
    {
      appt: 7,
      person: 7,
      office: "sgod",
      service: "partnership",
      date: today,
      status: "no_show",
      inAt: "08:30",
      serveAt: null,
      doneAt: null,
      priority: "none",
      survey: false,
    },
    {
      appt: null,
      person: 9,
      office: "records",
      service: "ctc",
      date: today,
      status: "checked_in",
      inAt: "09:50",
      serveAt: null,
      doneAt: null,
      priority: "pwd",
      survey: false,
    },
    {
      appt: null,
      person: 10,
      office: "cashier",
      service: "pay-fee",
      date: today,
      status: "complete",
      inAt: "08:20",
      serveAt: "08:31",
      doneAt: "08:44",
      priority: "none",
      survey: true,
    },
    {
      appt: null,
      person: 11,
      office: "personnel",
      service: "leave",
      date: today,
      status: "being_served",
      inAt: "09:05",
      serveAt: "09:18",
      doneAt: null,
      priority: "none",
      survey: false,
      trail: [["personnel", "09:18", "09:40", "Leave form checked"]],
    },
    {
      appt: 13,
      person: 12,
      office: "records",
      service: "service-record",
      date: openDay(-1),
      status: "complete",
      inAt: "08:55",
      serveAt: "09:04",
      doneAt: "09:26",
      priority: "none",
      survey: true,
    },
    {
      appt: 14,
      person: 2,
      office: "cashier",
      service: "pay-fee",
      date: openDay(-2),
      status: "complete",
      inAt: "09:50",
      serveAt: "10:02",
      doneAt: "10:12",
      priority: "none",
      survey: true,
    },
    {
      appt: 15,
      person: 5,
      office: "personnel",
      service: "coe",
      date: openDay(-3),
      status: "complete",
      inAt: "13:50",
      serveAt: "14:05",
      doneAt: "14:31",
      priority: "senior",
      survey: true,
    },
    {
      appt: null,
      person: 6,
      office: "ict",
      service: "email-reset",
      date: openDay(-1),
      status: "complete",
      inAt: "10:10",
      serveAt: "10:16",
      doneAt: "10:27",
      priority: "none",
      survey: true,
    },
    {
      appt: null,
      person: 8,
      office: "accounting",
      service: "voucher",
      date: openDay(-2),
      status: "complete",
      inAt: "13:20",
      serveAt: "13:48",
      doneAt: "14:15",
      priority: "none",
      survey: true,
      trail: [
        ["accounting", "13:48", "14:02", "Voucher verified"],
        ["cashier", "14:04", "14:15", "Check released"],
      ],
    },
  ];
  const visits: Visit[] = visitRows.map((v, i) => {
    const appt = v.appt ? appointments[v.appt - 1] : undefined;
    const inAt = at(v.date, v.inAt);
    const servedAt = v.serveAt ? at(v.date, v.serveAt) : null;
    const completedAt = v.doneAt ? at(v.date, v.doneAt) : null;
    const history: Visit["history"] = [];
    if (v.status === "no_show") {
      history.push({ status: "no_show", at: inAt, by: "Front Desk" });
    } else {
      history.push({ status: "checked_in", at: inAt, by: "Front Desk" });
      if (servedAt) history.push({ status: "being_served", at: servedAt, by: "Office Staff" });
      if (completedAt) history.push({ status: "complete", at: completedAt, by: "Office Staff" });
    }
    return {
      id: `v${i + 1}`,
      token: appt ? appt.token : tok(),
      personId: P(v.person),
      appointmentId: appt ? appt.id : null,
      officeId: v.office,
      serviceId: v.service,
      date: v.date,
      status: v.status,
      priority: v.priority,
      checkedInAt: v.status === "no_show" ? null : inAt,
      servedAt,
      completedAt,
      minutes: completedAt ? Math.round((completedAt - inAt) / 60000) : null,
      history,
      trail: (v.trail ?? []).map(([officeId, a, b, outcome]) => ({
        officeId,
        timeIn: at(v.date, a),
        timeOut: at(v.date, b),
        outcome,
      })),
      surveyDone: v.survey,
    };
  });

  // 30 survey responses: one per surveyed visit, the rest from earlier weeks.
  const surveys: Survey[] = [];
  const tasks: Task[] = [];
  const surveyed = visits.filter((v) => v.surveyDone);
  for (let i = 0; i < 30; i++) {
    const visit = surveyed[i];
    const office = visit ? visit.officeId : pick(OFFICES).id;
    const low = !visit && i % 7 === 6;
    const rating = low ? 1 + Math.floor(r() * 2) : 3 + Math.floor(r() * 3);
    const when = visit?.completedAt ?? at(addDays(today, -(3 + i)), "11:00");
    const survey: Survey = {
      id: `s${i + 1}`,
      visitId: visit ? visit.id : null,
      officeId: office,
      rating,
      ccAware: r() > 0.3,
      comment: low ? pick(LOW_COMMENTS) : pick(COMMENTS),
      at: when + 5 * 60000,
    };
    surveys.push(survey);
    if (low) {
      const done = tasks.length % 2 === 1;
      tasks.push({
        id: `t${tasks.length + 1}`,
        surveyId: survey.id,
        officeId: office,
        said: survey.comment,
        did: done
          ? "Added a second window during peak hours and posted the updated checklist."
          : "",
        open: !done,
        at: survey.at,
      });
    }
  }

  // 20 documents across every status.
  const docStatuses: DocStatus[] = [
    "Received",
    "Received",
    "In Transit",
    "In Transit",
    "In Transit",
    "For Action",
    "For Action",
    "For Action",
    "For Action",
    "For Action",
    "On Hold",
    "On Hold",
    "Completed",
    "Completed",
    "Ready for pickup",
    "Ready for pickup",
    "Released",
    "Released",
    "Archived",
    "Archived",
  ];
  const routeOffices = [
    "personnel",
    "accounting",
    "legal",
    "sgod",
    "cid",
    "cashier",
    "supply",
    "sds",
  ];
  const urgencies: Urgency[] = ["Routine", "Routine", "Urgent", "Rush"];
  const officeName = (id: string) => OFFICES.find((o) => o.id === id)?.name ?? id;
  const documents: Doc[] = docStatuses.map((status, i) => {
    const [type, subject] = DOC_SUBJECTS[i % DOC_SUBJECTS.length] as [string, string];
    const target = routeOffices[i % routeOffices.length] as string;
    const createdAt = at(addDays(today, -(2 + (i % 9))), "09:00") + i * 420000;
    const step = 5 * 3600000;
    const rank = [
      "Received",
      "In Transit",
      "For Action",
      "On Hold",
      "Completed",
      "Ready for pickup",
      "Released",
      "Archived",
    ].indexOf(status);
    const history: DocEvent[] = [];
    const add = (
      n: number,
      action: string,
      st: DocStatus,
      officeId: string,
      by: string,
      remarks = "",
    ) =>
      history.push({
        at: Math.min(createdAt + n * step, nowDate.getTime() - 60000),
        by,
        action,
        status: st,
        officeId,
        remarks,
      });
    add(0, "Received at Records", "Received", RECORDS_OFFICE, "Records Officer");
    if (rank >= 1)
      add(1, `Routed to ${officeName(target)}`, "In Transit", target, "Records Officer");
    if (rank >= 2)
      add(2, "Received by office", "For Action", target, `Office Staff · ${officeName(target)}`);
    if (rank === 3)
      add(
        3,
        "Placed on hold",
        "On Hold",
        target,
        `Office Staff · ${officeName(target)}`,
        "Waiting for a missing attachment",
      );
    if (rank >= 4)
      add(
        3,
        "Action completed",
        "Completed",
        RECORDS_OFFICE,
        `Office Staff · ${officeName(target)}`,
      );
    if (rank >= 5)
      add(4, "Marked ready for pickup", "Ready for pickup", RECORDS_OFFICE, "Records Officer");
    if (rank >= 6) add(5, "Released to owner", "Released", RECORDS_OFFICE, "Records Officer");
    if (rank >= 7) add(6, "Archived", "Archived", RECORDS_OFFICE, "Records Officer");
    const last = history[history.length - 1];
    const encoded = i >= 2;
    return {
      id: `d${i + 1}`,
      tracking: `SDOC-${year}-IN-${String(103 + i).padStart(6, "0")}`,
      token: tok(),
      personId: P((i % 12) + 1),
      fileName: `${subject.toLowerCase().replace(/[^a-z]+/g, "-")}.pdf`,
      type: encoded ? type : "",
      source: encoded
        ? pick(["Walk-in client", "Public school", "Private school", "Regional Office"])
        : "",
      subject,
      urgency: encoded ? pick(urgencies) : "Routine",
      dueDate: encoded ? addDays(today, (i % 8) - 3) : null,
      encoded,
      status,
      officeId: last ? last.officeId : RECORDS_OFFICE,
      history,
      createdAt,
    };
  });

  const partners: Partner[] = [
    {
      id: "pt1",
      name: "Mindoro Sunrise Cooperative",
      sector: "Cooperative",
      project: "Brigada Eskwela paint and repair drive",
      received: "120 gallons of paint and 40 volunteers",
      provided: "Certificate of recognition and site coordination",
      contact: "",
      approved: true,
      isPublic: true,
    },
    {
      id: "pt2",
      name: "Halcon Builders Supply",
      sector: "Private business",
      project: "Handwashing stations for 8 elementary schools",
      received: "8 handwashing stations with installation",
      provided: "School site assessment",
      contact: "",
      approved: true,
      isPublic: true,
    },
    {
      id: "pt3",
      name: "Oriental Seas Foundation",
      sector: "Non-government organization",
      project: "Reading corners for Grade 1 to 3",
      received: "1,500 storybooks and 12 shelves",
      provided: "Teacher training venue",
      contact: "",
      approved: true,
      isPublic: true,
    },
    {
      id: "pt4",
      name: "TechBridge Mindoro",
      sector: "Private business",
      project: "Refurbished computers for ALS centers",
      received: "25 refurbished desktop computers",
      provided: "ICT Unit technical check and deployment",
      contact: "",
      approved: true,
      isPublic: true,
    },
    {
      id: "pt5",
      name: "Baco-Calapan Alumni Circle",
      sector: "Alumni group",
      project: "School garden starter kits",
      received: "Seedlings and tools for 10 schools",
      provided: "Gulayan sa Paaralan coordination",
      contact: "",
      approved: true,
      isPublic: false,
    },
    {
      id: "pt6",
      name: "Lakbay Aral Transport Group",
      sector: "Private business",
      project: "Free rides for division athletic meet delegates",
      received: "Proposed: 6 vans for 3 days",
      provided: "Proposed: event acknowledgment",
      contact: "0917 555 0199",
      approved: false,
      isPublic: false,
    },
  ];

  const notifications: Notice[] = [
    {
      id: "n1",
      at: at(today, "08:00"),
      personId: "p1",
      channel: "in-app",
      title: "Booking confirmed",
      body: `Your booking ${appointments[0]?.ref ?? ""} at the Records Section is confirmed.`,
      read: false,
    },
    {
      id: "n2",
      at: at(addDays(today, -1), "15:10"),
      personId: "p3",
      channel: "in-app",
      title: "Ready for pickup",
      body: `Document ${documents[14]?.tracking ?? ""} is ready for pickup at the Records Section.`,
      read: true,
    },
    {
      id: "n3",
      at: at(addDays(today, -1), "15:10"),
      personId: "p3",
      channel: "sms",
      title: "Ready for pickup",
      body: `SDO Calapan: Document ${documents[14]?.tracking ?? ""} is ready for pickup. Bring a valid ID.`,
      read: true,
    },
  ];

  return {
    offices: OFFICES.map((o) => ({ ...o, services: o.services.map((s) => ({ ...s })) })),
    people,
    appointments,
    visits,
    documents,
    surveys,
    tasks,
    partners,
    holidays,
    notifications,
    audit: [
      {
        id: "a1",
        at: nowDate.getTime(),
        actor: "System",
        action: "Demo data loaded",
        entity: "system",
        detail: "Dummy data only. No real personal data.",
      },
    ],
    seq: 100,
    apptSeq: appointments.length + 1,
    docSeq: 103 + documents.length,
  };
}

export type Lang = "en" | "fil";
export type Role = "public" | "frontdesk" | "records" | "staff" | "admin";
export type Priority = "none" | "senior" | "pwd" | "pregnant";

export interface Service {
  id: string;
  name: string;
  minutes: number;
  requirements: string[];
  keywords: string[];
}

export interface Office {
  id: string;
  name: string;
  floor: 1 | 2;
  room: string;
  head: string;
  open: string;
  close: string;
  phone: string;
  email: string;
  services: Service[];
  map: { x: number; y: number; w: number; h: number };
  /** One plain sentence that leads a visitor to the door. */
  way: string;
}

export interface Person {
  accountId?: string;
  id: string;
  name: string;
  phone: string;
  email: string;
  registered: boolean;
  lastOfficeId: string | null;
}

export type ApptStatus = "pending" | "confirmed" | "declined";

export interface Appointment {
  id: string;
  ref: string;
  /** Opaque random token: the only thing a QR code holds. */
  token: string;
  personId: string;
  officeId: string;
  serviceId: string;
  date: string;
  time: string;
  status: ApptStatus;
  priority: Priority;
  createdAt: number;
}

export type VisitStatus = "checked_in" | "being_served" | "complete" | "no_show";

export interface VisitEvent {
  status: VisitStatus;
  at: number;
  by: string;
}

export interface TrailStop {
  officeId: string;
  timeIn: number;
  timeOut: number;
  outcome: string;
}

export interface Visit {
  id: string;
  token: string;
  personId: string;
  appointmentId: string | null;
  officeId: string;
  serviceId: string | null;
  date: string;
  status: VisitStatus;
  priority: Priority;
  checkedInAt: number | null;
  servedAt: number | null;
  completedAt: number | null;
  /** Visit length in minutes, recorded when service is marked complete. */
  minutes: number | null;
  history: VisitEvent[];
  trail: TrailStop[];
  surveyDone: boolean;
}

export const DOC_STATUSES = [
  "Received",
  "In Transit",
  "For Action",
  "On Hold",
  "Completed",
  "Ready for pickup",
  "Released",
  "Archived",
] as const;
export type DocStatus = (typeof DOC_STATUSES)[number];
export type Urgency = "Routine" | "Urgent" | "Rush";

export interface DocEvent {
  at: number;
  by: string;
  action: string;
  status: DocStatus;
  officeId: string;
  remarks: string;
}

export interface Doc {
  filePath?: string;
  id: string;
  tracking: string;
  token: string;
  personId: string;
  fileName: string;
  type: string;
  source: string;
  subject: string;
  urgency: Urgency;
  dueDate: string | null;
  encoded: boolean;
  status: DocStatus;
  officeId: string;
  history: DocEvent[];
  createdAt: number;
}

export interface Survey {
  id: string;
  visitId: string | null;
  officeId: string;
  rating: number;
  ccAware: boolean;
  comment: string;
  at: number;
}

export interface Task {
  id: string;
  surveyId: string;
  officeId: string;
  said: string;
  did: string;
  open: boolean;
  at: number;
}

export interface Partner {
  id: string;
  name: string;
  sector: string;
  project: string;
  received: string;
  provided: string;
  contact: string;
  approved: boolean;
  isPublic: boolean;
}

export interface Holiday {
  date: string;
  name: string;
}

export interface Notice {
  id: string;
  at: number;
  personId: string | null;
  channel: "in-app" | "sms";
  title: string;
  body: string;
  read: boolean;
}

export interface AuditEntry {
  id: string;
  at: number;
  actor: string;
  action: string;
  entity: string;
  detail: string;
}

export interface State {
  occupied?: string[];
  offices: Office[];
  people: Person[];
  appointments: Appointment[];
  visits: Visit[];
  documents: Doc[];
  surveys: Survey[];
  tasks: Task[];
  partners: Partner[];
  holidays: Holiday[];
  notifications: Notice[];
  audit: AuditEntry[];
  seq: number;
  apptSeq: number;
  docSeq: number;
}

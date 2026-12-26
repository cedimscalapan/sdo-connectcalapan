import { FilePlus2, FileX, ScanLine } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  canDoc,
  docAction,
  encodeDocument,
  officeName,
  personOf,
  recordScan,
  submitDocument,
  type DocAction,
} from "@/lib/actions";
import { addDays, fmtDate, ymd } from "@/lib/dates";
import { RECORDS_OFFICE } from "@/lib/seed";
import { useApp } from "@/lib/store";
import type { Doc, DocStatus, Urgency } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PrintSheet } from "@/modules/shared/PrintSheet";
import { QrCode } from "@/modules/shared/QrCode";
import {
  BigButton,
  EmptyState,
  Field,
  PageHeader,
  Panel,
  PrintButton,
  RoleGate,
  SelectInput,
  TextInput,
} from "@/modules/shared/ui";

import { DocHistory, DocSummary } from "./DocBits";

const FILTERS: { id: string; label: string; statuses: DocStatus[] }[] = [
  { id: "encode", label: "To encode", statuses: ["Received"] },
  { id: "offices", label: "With offices", statuses: ["In Transit", "For Action", "On Hold"] },
  { id: "release", label: "To release", statuses: ["Completed", "Ready for pickup"] },
  { id: "done", label: "Done", statuses: ["Released", "Archived"] },
];
const TYPES = [
  "Request",
  "Application",
  "Memorandum",
  "Endorsement",
  "Voucher",
  "Report",
  "Complaint",
  "Other",
];
const SOURCES = [
  "Walk-in client",
  "Public school",
  "Private school",
  "Regional Office",
  "Other agency",
];
const URGENCIES: Urgency[] = ["Routine", "Urgent", "Rush"];
const RELEASE_ACTIONS: { action: DocAction; label: string }[] = [
  { action: "ready", label: "Mark ready for pickup" },
  { action: "release", label: "Release to owner" },
  { action: "archive", label: "Archive" },
];

export function RecordsScreen() {
  return (
    <RoleGate allow={["records"]}>
      <Records />
    </RoleGate>
  );
}

function Records() {
  const { s, t, run } = useApp();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("encode");
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const q = query.trim().toLowerCase();
  const active = FILTERS.find((f) => f.id === filter);
  const shown = s.documents.filter((d) =>
    q
      ? d.tracking.toLowerCase().includes(q) ||
        d.token.toLowerCase() === q ||
        d.subject.toLowerCase().includes(q)
      : (active?.statuses.includes(d.status) ?? true),
  );
  const open = s.documents.find((d) => d.id === openId);

  return (
    <div className="grid gap-4">
      <PageHeader
        title={t("Records")}
        subtitle={t("A scan only records movement. Routing and release need your tap.")}
        back={false}
      />
      <form
        className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
        onSubmit={async (e) => {
          e.preventDefault();
          const hit = await run("recordScan", query);
          if (hit?.kind === "document") {
            setOpenId(hit.id);
            toast.info(t("Scan recorded. The status did not change."));
          }
        }}
      >
        <Field
          label={t("Scan or search a document")}
          htmlFor="doc-search"
          hint={t("A handheld scanner types the code here. Press Enter to record the scan.")}
        >
          <div className="relative">
            <ScanLine
              className="pointer-events-none absolute left-3 top-3.5 size-5 text-muted-foreground"
              aria-hidden
            />
            <TextInput
              id="doc-search"
              className="pl-10"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("Tracking number, code or subject")}
            />
          </div>
        </Field>
        <BigButton type="button" variant="secondary" onClick={() => setAdding(true)}>
          <FilePlus2 aria-hidden /> {t("Receive at counter")}
        </BigButton>
      </form>

      {!q && (
        <div
          className="flex gap-2 overflow-x-auto pb-1"
          role="group"
          aria-label={t("Filter documents")}
        >
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className="min-h-11 shrink-0 rounded-full border-2 border-border bg-card px-4 text-base font-bold focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {t(f.label)} ({s.documents.filter((d) => f.statuses.includes(d.status)).length})
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 && (
        <EmptyState
          icon={FileX}
          title={q ? t("No document matches your search") : t("Nothing here right now")}
          text={t("Documents will appear here as they move.")}
        />
      )}
      <ul className="grid gap-3">
        {shown.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              onClick={() => setOpenId(d.id)}
              className="w-full rounded-2xl border-2 border-border bg-card p-4 text-left shadow-card focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
            >
              <DocSummary doc={d} showDownload={false} />
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={open !== undefined} onOpenChange={(o) => !o && setOpenId(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl">
          {open && <DocDetail doc={open} />}
        </DialogContent>
      </Dialog>
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl">
          <CounterForm
            onDone={(doc) => {
              setAdding(false);
              setFilter("encode");
              setOpenId(doc.id);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DocDetail({ doc }: { doc: Doc }) {
  const { s, t, lang, run } = useApp();
  const today = ymd(new Date());
  const [type, setType] = useState(doc.type || "Request");
  const [source, setSource] = useState(doc.source || "Walk-in client");
  const [subject, setSubject] = useState(doc.subject);
  const [urgency, setUrgency] = useState<Urgency>(doc.urgency);
  const [dueDate, setDueDate] = useState(doc.dueDate ?? addDays(today, 5));
  const [toOfficeId, setToOfficeId] = useState(
    s.offices.find((o) => o.id !== RECORDS_OFFICE)?.id ?? "",
  );
  const owner = personOf(s, doc.personId);

  const slip = (
    <div className="grid gap-3 text-base">
      <p className="text-xl font-bold">{t("Routing slip")}</p>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
        <QrCode
          token={doc.token}
          size={120}
          label={t("QR code for {ref}", { ref: doc.tracking })}
        />
        <div>
          <p className="font-mono text-lg font-bold">{doc.tracking}</p>
          <p>
            {doc.type} · {doc.source}
          </p>
          <p>
            <strong>{doc.subject}</strong>
          </p>
          <p>
            {t(doc.urgency)}
            {doc.dueDate && (
              <>
                {" "}
                · {t("Due")} {fmtDate(doc.dueDate, lang)}
              </>
            )}
          </p>
          <p>
            {t("Route to")}: <strong>{officeName(s, doc.officeId)}</strong>
          </p>
        </div>
      </div>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            {["Office", "Received by", "Date and time", "Action taken"].map((h) => (
              <th key={h} className="border-2 border-foreground p-1 text-left">
                {t(h)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3].map((i) => (
            <tr key={i}>
              {[0, 1, 2, 3].map((j) => (
                <td key={j} className="h-10 border-2 border-foreground" />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm">
        {t("A scan of this code only records movement. It is not an approval or a signature.")}
      </p>
    </div>
  );

  return (
    <div className="grid gap-4">
      <DialogHeader>
        <DialogTitle className="text-2xl">{t("Document")}</DialogTitle>
        <DialogDescription className="text-base">
          {t("Submitted by")}: {owner?.name ?? "—"} {doc.fileName && <>· {doc.fileName}</>}
        </DialogDescription>
      </DialogHeader>
      <DocSummary doc={doc} />

      {doc.status === "Received" && (
        <form
          className="grid gap-3 rounded-xl border-2 border-border p-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await run("encodeDocument", doc.id, {
                type,
                source,
                subject,
                urgency,
                dueDate,
                toOfficeId,
              })
            )
              toast.success(t("Encoded and routed."));
          }}
        >
          <p className="text-lg font-bold">{t("Encode and route")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("Type")} htmlFor="e-type">
              <SelectInput id="e-type" value={type} onChange={(e) => setType(e.target.value)}>
                {TYPES.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </SelectInput>
            </Field>
            <Field label={t("Source")} htmlFor="e-source">
              <SelectInput id="e-source" value={source} onChange={(e) => setSource(e.target.value)}>
                {SOURCES.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </SelectInput>
            </Field>
          </div>
          <Field label={t("Subject")} htmlFor="e-subject">
            <TextInput
              id="e-subject"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("Urgency")} htmlFor="e-urgency">
              <SelectInput
                id="e-urgency"
                value={urgency}
                onChange={(e) =>
                  setUrgency(URGENCIES.find((u) => u === e.target.value) ?? "Routine")
                }
              >
                {URGENCIES.map((x) => (
                  <option key={x} value={x}>
                    {t(x)}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label={t("Due date")} htmlFor="e-due">
              <TextInput
                id="e-due"
                type="date"
                min={today}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </Field>
          </div>
          <Field label={t("Route to")} htmlFor="e-office">
            <SelectInput
              id="e-office"
              value={toOfficeId}
              onChange={(e) => setToOfficeId(e.target.value)}
            >
              {s.offices
                .filter((o) => o.id !== RECORDS_OFFICE)
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
            </SelectInput>
          </Field>
          <BigButton type="submit">{t("Save and route")}</BigButton>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {RELEASE_ACTIONS.filter((a) => canDoc(doc, a.action)).map((a) => (
          <BigButton
            key={a.action}
            variant={a.action === "archive" ? "outline" : "default"}
            onClick={async () => {
              if (
                (await run("docAction", doc.id, a.action, { toOfficeId: null, remarks: "" })) &&
                a.action === "ready"
              )
                toast.success(t("Owner notified in the app."));
            }}
          >
            {t(a.label)}
          </BigButton>
        ))}
        {doc.encoded && <PrintButton label={t("Print routing slip")} />}
      </div>
      <DocHistory doc={doc} />
      {doc.encoded && <PrintSheet>{slip}</PrintSheet>}
    </div>
  );
}

function CounterForm({ onDone }: { onDone: (doc: Doc) => void }) {
  const { t, run } = useApp();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [attachment, setAttachment] = useState<File>();
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (attachment && attachment.size > 5242880) {
          toast.error("Choose a file under 5 MB.");
          return;
        }
        const doc = await run(
          "submitDocument",
          { name, phone, email: "", subject, fileName: "" },
          attachment,
        );
        if (doc) onDone(doc);
        else toast.error(t("Please enter the name, mobile number and subject."));
      }}
    >
      <DialogHeader>
        <DialogTitle className="text-2xl">{t("Receive at counter")}</DialogTitle>
        <DialogDescription className="text-base">
          {t("For paper documents handed over in person.")}
        </DialogDescription>
      </DialogHeader>
      <Field label={t("Full name")} htmlFor="c-name">
        <TextInput id="c-name" required value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label={t("Mobile number")} htmlFor="c-phone">
        <TextInput
          id="c-phone"
          type="tel"
          inputMode="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </Field>
      <Field label={t("Subject")} htmlFor="c-subject">
        <TextInput
          id="c-subject"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </Field>
      <label>
        Scanned copy (PDF, JPEG or PNG, up to 5 MB)
        <input
          type="file"
          accept="application/pdf,image/png,image/jpeg"
          onChange={(e) => setAttachment(e.target.files?.[0])}
        />
      </label>
      <BigButton type="submit">{t("Create tracking number")}</BigButton>
    </form>
  );
}

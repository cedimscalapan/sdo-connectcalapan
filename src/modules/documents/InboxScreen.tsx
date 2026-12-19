import { Inbox, ScanLine } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { canDoc, docAction, isOverdue, recordScan, type DocAction } from "@/lib/actions";
import { ymd } from "@/lib/dates";
import { useApp } from "@/lib/store";
import type { Doc } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BigButton,
  EmptyState,
  Field,
  PageHeader,
  RoleGate,
  SelectInput,
  TextInput,
} from "@/modules/shared/ui";
import { VisitorList } from "@/modules/visits/VisitorList";

import { DocHistory, DocSummary } from "./DocBits";

const ONE_TAP: { action: DocAction; label: string; primary: boolean }[] = [
  { action: "receive", label: "Receive", primary: true },
  { action: "complete", label: "Complete", primary: true },
  { action: "resume", label: "Resume", primary: true },
  { action: "hold", label: "Hold", primary: false },
];

export function InboxScreen() {
  return (
    <RoleGate allow={["staff"]}>
      <InboxBody />
    </RoleGate>
  );
}

function InboxBody() {
  const { s, t, session, setSession, run } = useApp();
  const [scan, setScan] = useState("");
  const [seen, setSeen] = useState<string | null>(null);
  const [forward, setForward] = useState<Doc | null>(null);
  const today = ymd(new Date());

  const docs = s.documents
    .filter(
      (d) =>
        d.officeId === session.officeId &&
        (d.status === "In Transit" || d.status === "For Action" || d.status === "On Hold"),
    )
    .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));

  return (
    <div>
      <PageHeader
        title={t("My Inbox")}
        subtitle={t("One tap to receive, forward or complete.")}
        back={false}
      />
      <div className="mb-4 max-w-sm">
        <Field label={t("My office")} htmlFor="my-office">
          <SelectInput
            id="my-office"
            value={session.officeId}
            onChange={(e) => setSession({ officeId: e.target.value })}
          >
            {s.offices.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </SelectInput>
        </Field>
      </div>
      <Tabs defaultValue="docs">
        <TabsList className="mb-4 grid h-auto w-full grid-cols-2 rounded-xl p-1">
          <TabsTrigger value="docs" className="min-h-11 rounded-lg text-base font-bold">
            {t("Documents")} ({docs.length})
          </TabsTrigger>
          <TabsTrigger value="visitors" className="min-h-11 rounded-lg text-base font-bold">
            {t("Visitors")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="docs" className="grid gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const hit = run((state, ctx) => recordScan(state, scan, ctx));
              if (hit?.kind === "document") {
                setSeen(hit.id);
                toast.info(t("Scan recorded. The status did not change."));
              } else toast.error(t("We could not find that code"));
              setScan("");
            }}
          >
            <Field
              label={t("Scan a document QR")}
              htmlFor="inbox-scan"
              hint={t("A scan only records movement. Tap Receive to accept the document.")}
            >
              <div className="relative">
                <ScanLine
                  className="pointer-events-none absolute left-3 top-3.5 size-5 text-muted-foreground"
                  aria-hidden
                />
                <TextInput
                  id="inbox-scan"
                  className="pl-10"
                  value={scan}
                  onChange={(e) => setScan(e.target.value)}
                  placeholder={t("Tracking number or code")}
                />
              </div>
            </Field>
          </form>

          {docs.length === 0 && (
            <EmptyState
              icon={Inbox}
              title={t("Your inbox is clear")}
              text={t("Documents routed to your office will appear here.")}
            />
          )}
          <ul className="grid gap-3">
            {docs.map((d) => {
              const overdue = isOverdue(d, today);
              const soon = !overdue && d.dueDate !== null && d.dueDate <= today;
              return (
                <li
                  key={d.id}
                  className={`grid gap-3 rounded-2xl border-2 border-l-8 bg-card p-4 shadow-card ${overdue ? "border-destructive" : soon ? "border-accent" : "border-border"} ${seen === d.id ? "ring-3 ring-ring" : ""}`}
                >
                  <DocSummary doc={d} />
                  <div className="flex flex-wrap gap-2">
                    {ONE_TAP.filter((a) => canDoc(d, a.action)).map((a) => (
                      <BigButton
                        key={a.action}
                        variant={a.primary ? "default" : "outline"}
                        onClick={() =>
                          run((state, ctx) =>
                            docAction(
                              state,
                              d.id,
                              a.action,
                              { toOfficeId: null, remarks: "" },
                              ctx,
                            ),
                          )
                        }
                      >
                        {t(a.label)}
                      </BigButton>
                    ))}
                    {canDoc(d, "forward") && (
                      <BigButton variant="secondary" onClick={() => setForward(d)}>
                        {t("Forward")}
                      </BigButton>
                    )}
                  </div>
                  <DocHistory doc={d} />
                </li>
              );
            })}
          </ul>
        </TabsContent>

        <TabsContent value="visitors">
          <VisitorList officeId={session.officeId} canWalkIn={false} />
        </TabsContent>
      </Tabs>

      <Dialog open={forward !== null} onOpenChange={(o) => !o && setForward(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl">
          {forward && <ForwardForm doc={forward} onDone={() => setForward(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ForwardForm({ doc, onDone }: { doc: Doc; onDone: () => void }) {
  const { s, t, run } = useApp();
  const others = s.offices.filter((o) => o.id !== doc.officeId);
  const [toOfficeId, setToOfficeId] = useState(others[0]?.id ?? "");
  const [remarks, setRemarks] = useState("");
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (run((state, ctx) => docAction(state, doc.id, "forward", { toOfficeId, remarks }, ctx)))
          toast.success(t("Forwarded."));
        onDone();
      }}
    >
      <DialogHeader>
        <DialogTitle className="text-2xl">{t("Forward")}</DialogTitle>
        <DialogDescription className="font-mono text-base">{doc.tracking}</DialogDescription>
      </DialogHeader>
      <Field label={t("Route to")} htmlFor="f-office">
        <SelectInput
          id="f-office"
          value={toOfficeId}
          onChange={(e) => setToOfficeId(e.target.value)}
        >
          {others.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </SelectInput>
      </Field>
      <Field label={t("Remarks (optional)")} htmlFor="f-remarks">
        <TextInput id="f-remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
      </Field>
      <BigButton type="submit">{t("Forward")}</BigButton>
    </form>
  );
}

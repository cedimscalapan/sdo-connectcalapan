import { Attachment } from "@/lib/records";
import { isOverdue, officeName } from "@/lib/actions";
import { fmtDate, fmtDateTime, ymd } from "@/lib/dates";
import { useApp } from "@/lib/store";
import type { Doc } from "@/lib/types";
import { Pill, StatusPill } from "@/modules/shared/ui";

export function DuePill({ doc }: { doc: Doc }) {
  const { t, lang } = useApp();
  if (!doc.dueDate) return null;
  const today = ymd(new Date());
  if (isOverdue(doc, today))
    return (
      <Pill tone="bad">
        {t("Overdue")} · {fmtDate(doc.dueDate, lang)}
      </Pill>
    );
  return (
    <Pill tone={doc.dueDate === today ? "warn" : "muted"}>
      {t("Due")} {fmtDate(doc.dueDate, lang)}
    </Pill>
  );
}

/** Staff-only summary of a document. The public tracker never uses this. */
export function DocSummary({ doc, showDownload = true }: { doc: Doc; showDownload?: boolean }) {
  const { s, t } = useApp();
  return (
    <div className="min-w-0">
      <p className="font-mono text-base font-bold">{doc.tracking}</p>
      <p className="text-lg font-bold leading-snug">{doc.subject}</p>
      {showDownload && <Attachment doc={doc} />}
      <p className="text-sm text-muted-foreground">
        {doc.type || t("Not yet encoded")} {doc.source && <>· {doc.source}</>} · {t("Now at")}:{" "}
        {officeName(s, doc.officeId)}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <StatusPill status={doc.status} />
        {doc.encoded && doc.urgency !== "Routine" && <Pill tone="warn">{t(doc.urgency)}</Pill>}
        <DuePill doc={doc} />
      </div>
    </div>
  );
}

/** Chain of custody: who, when, action and remarks for every step. */
export function DocHistory({ doc }: { doc: Doc }) {
  const { s, t, lang } = useApp();
  return (
    <details className="rounded-xl bg-muted p-3 text-sm">
      <summary className="cursor-pointer text-base font-bold">
        {t("Chain of custody")} ({doc.history.length})
      </summary>
      <ol className="mt-2 grid gap-2">
        {[...doc.history].reverse().map((h, i) => (
          <li key={`${h.at}${i}`} className="border-l-4 border-primary pl-2">
            <strong>{h.action}</strong> · {t(h.status)}
            <br />
            {fmtDateTime(h.at, lang)} · {h.by} · {officeName(s, h.officeId)}
            {h.remarks && (
              <>
                <br />
                {t("Remarks")}: {h.remarks}
              </>
            )}
          </li>
        ))}
      </ol>
    </details>
  );
}

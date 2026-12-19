import { useApp } from "@/lib/store";
import { PageHeader, Panel, PrintButton } from "@/modules/shared/ui";

const LINES: [string, number][] = [
  ["Full name", 1],
  ["Mobile number or email", 1],
  ["Office to visit", 1],
  ["Service needed, or what the document is about", 2],
  ["Preferred date and time", 1],
];

/** For anyone without a phone or internet: print, fill in by hand, give to the Front Desk. */
export function PaperFormScreen() {
  const { t } = useApp();
  return (
    <div>
      <div className="print:hidden">
        <PageHeader
          title={t("Paper fallback form")}
          subtitle={t(
            "Print this form, fill it in by hand, and give it to the Front Desk. Staff will encode it for you.",
          )}
        />
        <div className="mb-4">
          <PrintButton label={t("Print this form")} />
        </div>
      </div>
      <Panel className="grid gap-5 print:border-0 print:shadow-none">
        <div>
          <p className="text-2xl font-bold">SDO-ConnectCalapan</p>
          <p className="text-base">{t("DepEd Schools Division Office · Calapan City")}</p>
          <p className="mt-1 text-lg font-bold">{t("Visit and document form")}</p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-base">
          {["Book a visit", "Walk-in check-in", "Submit a document", "Follow up a document"].map(
            (x) => (
              <span key={x} className="flex items-center gap-2">
                <span
                  className="inline-block size-5 rounded border-2 border-foreground"
                  aria-hidden
                />{" "}
                {t(x)}
              </span>
            ),
          )}
        </div>
        {LINES.map(([label, rows]) => (
          <div key={label}>
            <p className="text-base font-bold">{t(label)}</p>
            {Array.from({ length: rows }, (_, i) => (
              <div key={i} className="h-9 border-b-2 border-foreground" />
            ))}
          </div>
        ))}
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-base">
          <strong>{t("Priority lane")}:</strong>
          {["Senior citizen", "PWD", "Pregnant"].map((x) => (
            <span key={x} className="flex items-center gap-2">
              <span
                className="inline-block size-5 rounded border-2 border-foreground"
                aria-hidden
              />{" "}
              {t(x)}
            </span>
          ))}
        </div>
        <p className="flex items-start gap-2 text-base">
          <span
            className="mt-0.5 inline-block size-5 shrink-0 rounded border-2 border-foreground"
            aria-hidden
          />
          {t(
            "I agree that SDO Calapan may use these details to manage my visit, under the Data Privacy Act of 2012.",
          )}
        </p>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <div className="h-10 border-b-2 border-foreground" />
            <p className="text-sm">{t("Signature")}</p>
          </div>
          <div>
            <div className="h-10 border-b-2 border-foreground" />
            <p className="text-sm">{t("Date")}</p>
          </div>
        </div>
        <p className="border-t-2 border-dashed border-foreground pt-3 text-sm">
          {t("For staff: reference or tracking number")} ______________________
        </p>
      </Panel>
    </div>
  );
}

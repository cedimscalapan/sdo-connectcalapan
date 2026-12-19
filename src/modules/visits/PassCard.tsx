import { officeOf, serviceOf } from "@/lib/actions";
import { fmtClock, fmtDate } from "@/lib/dates";
import { directions } from "@/lib/directions";
import { useApp } from "@/lib/store";
import type { Priority } from "@/lib/types";
import { QrCode } from "@/modules/shared/QrCode";
import { PriorityPill } from "@/modules/shared/ui";

export interface PassInfo {
  token: string;
  title: string;
  name: string | null;
  officeId: string;
  serviceId: string | null;
  date: string;
  time: string | null;
  priority: Priority;
}

/** Visitor pass: who goes where and when, a QR with the token only, and directions. */
export function PassCard({
  pass,
  showDirections = true,
}: {
  pass: PassInfo;
  showDirections?: boolean;
}) {
  const { s, t, lang } = useApp();
  const office = officeOf(s, pass.officeId);
  const service = serviceOf(s, pass.officeId, pass.serviceId);
  return (
    <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
      <QrCode token={pass.token} label={t("QR code for {ref}", { ref: pass.title })} />
      <div className="min-w-0">
        <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
          {t("Visitor pass")}
        </p>
        <p className="text-2xl font-bold">{pass.title}</p>
        {pass.name && <p className="text-lg">{pass.name}</p>}
        <p className="mt-1 text-lg font-bold text-primary">{office?.name ?? pass.officeId}</p>
        {office && (
          <p className="text-base">
            {t("Floor {floor}, Room {room}", { floor: office.floor, room: office.room })}
          </p>
        )}
        {service && <p className="text-base">{service.name}</p>}
        <p className="text-base">
          {fmtDate(pass.date, lang)}
          {pass.time && <> · {fmtClock(pass.time, lang)}</>}
        </p>
        <div className="mt-2">
          <PriorityPill priority={pass.priority} />
        </div>
        {showDirections && office && (
          <>
            <p className="mt-3 text-base font-bold">{t("How to get there")}</p>
            <ol className="ml-5 list-decimal text-base">
              {directions(office, pass.priority !== "none", t).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}

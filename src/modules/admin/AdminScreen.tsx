import { StaffAccess } from "./StaffAccess";
import { OfficeForm } from "@/lib/OfficeForm";
import {
  Bell,
  FileClock,
  CalendarDays,
  Users,
  Timer,
  Star,
  ClipboardCheck,
  CalendarRange,
  FileText,
  CalendarOff,
  ClipboardList,
  Download,
  Handshake,
  ListChecks,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  addHoliday,
  addService,
  approvePartner,
  metrics,
  officeName,
  removeHoliday,
  removeService,
  resolveTask,
  setPartnerPublic,
  updateOffice,
} from "@/lib/actions";
import { fmtDate, fmtDateTime, ymd } from "@/lib/dates";
import { flags } from "@/lib/flags";
import { useApp } from "@/lib/store";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BigButton,
  EmptyState,
  Field,
  Panel,
  Pill,
  RoleGate,
  SelectInput,
  TextInput,
} from "@/modules/shared/ui";

const TABS: [string, string][] = [
  ["overview", "Overview"],
  ["access", "Users"],
  ["partners", "Partners"],
  ["catalog", "Offices and services"],
  ["holidays", "Holidays"],
  ["notices", "Notifications"],
  ["audit", "Audit log"],
];

export function AdminScreen() {
  return (
    <RoleGate allow={["admin"]}>
      <Admin />
    </RoleGate>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  alert = false,
}: {
  label: string;
  value: string | number;
  alert?: boolean;
  icon?: typeof Bell;
}) {
  return (
    <div
      className={`metric min-w-0 rounded-2xl border p-4 shadow-card ${alert ? "border-accent-foreground bg-accent text-accent-foreground" : "border-border bg-card"}`}
    >
      {Icon && <Icon aria-hidden size={19} />}
      <p className="text-3xl font-bold leading-none">{value}</p>
      <p className="mt-1 text-sm font-bold">{label}</p>
    </div>
  );
}

/** A light bar chart drawn with plain boxes, so it follows the data instantly. */
function Bars({
  rows,
  max,
}: {
  rows: { label: string; value: number; text: string }[];
  max: number;
}) {
  if (!rows.some((r) => r.value > 0))
    return <p className="py-5 text-sm text-muted-foreground">No activity recorded yet.</p>;
  return (
    <ul className="grid gap-1.5">
      {rows.map((r) => (
        <li
          key={r.label}
          className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto] items-center gap-2 text-sm"
        >
          <span className="truncate font-bold">{r.label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <span
              className="block h-full rounded-full bg-primary"
              style={{ width: `${max > 0 ? Math.max(2, (r.value / max) * 100) : 0}%` }}
            />
          </span>
          <span className="w-10 text-right font-bold">{r.text}</span>
        </li>
      ))}
    </ul>
  );
}

function Admin() {
  const { s, t, lang, run } = useApp();
  const [now] = useState(() => Date.now());
  const [tab, setTab] = useState("overview");
  const m = metrics(s, now);
  const today = ymd(new Date(now));
  const exportMock = (kind: string) =>
    toast.info(t("Mock export: a {kind} report would download here.", { kind }));

  return (
    <div>
      <h1 className="sr-only">{t("Dashboard")}</h1>
      <Tabs value={tab} onValueChange={setTab}>
        <div className="dashboard-tools">
          <select
            aria-label="Dashboard section"
            className="h-11 min-w-0 rounded-lg border border-input bg-card px-3 font-semibold lg:hidden"
            value={tab}
            onChange={(e) => setTab(e.target.value)}
          >
            {TABS.map(([id, label]) => (
              <option key={id} value={id}>
                {t(label)}
              </option>
            ))}
          </select>
          <TabsList className="dashboard-tabs hidden lg:flex h-auto min-w-0 justify-start gap-1 overflow-x-auto rounded-xl p-1">
            {TABS.map(([id, label]) => (
              <TabsTrigger
                key={id}
                value={id}
                className="min-h-11 shrink-0 rounded-lg px-3 text-base font-bold"
              >
                {t(label)}
              </TabsTrigger>
            ))}
          </TabsList>
          <time className="shrink-0 text-sm text-muted-foreground" dateTime={today}>
            {fmtDate(today, lang)}
          </time>
        </div>

        <TabsContent value="access">
          <StaffAccess />
        </TabsContent>
        <TabsContent value="overview" className="grid gap-4">
          <div className="metrics grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat icon={FileText} label={t("Pending documents")} value={m.pendingDocs} />
            <Stat
              icon={FileClock}
              label={t("Overdue documents")}
              value={m.overdueDocs}
              alert={m.overdueDocs > 0}
            />
            <Stat icon={Users} label={t("Visitors today")} value={m.visitorsToday} />
            <Stat icon={CalendarDays} label={t("Appointments today")} value={m.appointmentsToday} />
            <Stat icon={CalendarRange} label={t("Upcoming appointments")} value={m.upcoming} />
            <Stat
              icon={Timer}
              label={t("Average wait (minutes)")}
              value={s.visits.some((v) => v.servedAt) ? m.avgWait : "—"}
            />
            <Stat
              icon={Star}
              label={t("Satisfaction (out of 5)")}
              value={s.surveys.length ? m.overall.toFixed(1) : "—"}
            />
            <Stat
              icon={ClipboardCheck}
              label={t("Open follow-up tasks")}
              value={m.openTasks}
              alert={m.openTasks > 0}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Panel>
              <h2 className="mb-2 text-xl font-bold">{t("Busiest offices")}</h2>
              <Bars
                max={m.busiest[0]?.count ?? 0}
                rows={m.busiest
                  .slice(0, 6)
                  .map((b) => ({ label: b.name, value: b.count, text: String(b.count) }))}
              />
            </Panel>
            <Panel>
              <h2 className="mb-2 text-xl font-bold">{t("Peak hours")}</h2>
              <Bars
                max={Math.max(...m.peak.map((p) => p.count))}
                rows={m.peak.map((p) => ({
                  label: `${p.hour > 12 ? p.hour - 12 : p.hour}:00 ${p.hour >= 12 ? "PM" : "AM"}`,
                  value: p.count,
                  text: String(p.count),
                }))}
              />
            </Panel>
            <Panel>
              <h2 className="mb-2 text-xl font-bold">{t("Satisfaction by office")}</h2>
              <Bars
                max={5}
                rows={m.satisfaction.map((x) => ({
                  label: x.name,
                  value: x.score,
                  text: x.score.toFixed(1),
                }))}
              />
              <p className="mt-2 text-sm text-muted-foreground">
                {t("{n} survey answers", { n: s.surveys.length })} ·{" "}
                {t("{n}% know the Citizen's Charter", { n: m.ccAware })}
              </p>
            </Panel>
            <Panel>
              <h2 className="mb-2 text-xl font-bold">{t("Partner totals")}</h2>
              <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
                <Stat label={t("Approved")} value={m.partners.approved} />
                <Stat label={t("Public")} value={m.partners.shown} />
                <Stat label={t("To review")} value={m.partners.proposed} />
              </div>
              {flags.mockExports && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <BigButton variant="outline" onClick={() => exportMock("PDF")}>
                    <Download aria-hidden /> {t("Export PDF")}
                  </BigButton>
                  <BigButton variant="outline" onClick={() => exportMock("Excel")}>
                    <Download aria-hidden /> {t("Export Excel")}
                  </BigButton>
                </div>
              )}
            </Panel>
          </div>

          <Panel>
            <h2 className="text-xl font-bold">{t("You said, we did")}</h2>
            <p className="mb-3 text-base text-muted-foreground">
              {t("Low ratings (1 or 2) become follow-up tasks for the office head.")}
            </p>
            {s.tasks.length === 0 && (
              <EmptyState icon={ListChecks} title={t("No follow-up tasks")} />
            )}
            <ul className="grid gap-3">
              {s.tasks.map((task) => (
                <TaskRow
                  key={task.id}
                  id={task.id}
                  office={officeName(s, task.officeId)}
                  said={task.said}
                  did={task.did}
                  open={task.open}
                  when={fmtDateTime(task.at, lang)}
                />
              ))}
            </ul>
          </Panel>
        </TabsContent>

        <TabsContent value="partners" className="grid gap-3">
          <p className="text-base text-muted-foreground">
            {t(
              "Nothing is public until approved. Never publish learners' photos or personal data.",
            )}
          </p>
          {s.partners.length === 0 && (
            <EmptyState icon={Handshake} title={t("No partner projects to show yet")} />
          )}
          {s.partners.map((p) => (
            <Panel key={p.id} className="grid gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold">{p.name}</h2>
                <Pill tone={p.approved ? "ok" : "warn"}>
                  {p.approved ? t("Approved") : t("Proposed")}
                </Pill>
                <Pill tone={p.isPublic ? "info" : "muted"}>
                  {p.isPublic ? t("Public") : t("Private")}
                </Pill>
              </div>
              <p className="text-base">{p.project}</p>
              {p.received && <p className="text-sm text-muted-foreground">{p.received}</p>}
              {p.contact && (
                <p className="text-sm text-muted-foreground">
                  {t("Contact")}: {p.contact}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                {!p.approved && (
                  <BigButton onClick={() => run("approvePartner", p.id)}>{t("Approve")}</BigButton>
                )}
                <label className="flex min-h-11 items-center gap-2 text-base font-bold">
                  <Switch
                    checked={p.isPublic}
                    disabled={!p.approved}
                    onCheckedChange={(v) => run("setPartnerPublic", p.id, v)}
                  />
                  {t("Show to the public")}
                </label>
              </div>
            </Panel>
          ))}
        </TabsContent>

        <TabsContent value="catalog">
          <CatalogEditor />
        </TabsContent>

        <TabsContent value="holidays">
          <HolidayEditor today={today} />
        </TabsContent>

        <TabsContent value="notices" className="grid gap-2">
          {s.notifications.length === 0 && (
            <EmptyState icon={Bell} title={t("No notifications yet")} />
          )}
          {s.notifications.map((n) => (
            <Panel key={n.id} className="text-base">
              <div className="flex flex-wrap items-center gap-2">
                <strong>{t(n.title)}</strong>
                <Pill tone={n.channel === "sms" ? "warn" : "info"}>
                  {n.channel === "sms" ? t("Mock SMS") : t("In-app")}
                </Pill>
              </div>
              <p>{n.body}</p>
              <p className="text-sm text-muted-foreground">{fmtDateTime(n.at, lang)}</p>
            </Panel>
          ))}
        </TabsContent>

        <TabsContent value="audit">
          {s.audit.length === 0 && (
            <EmptyState icon={ClipboardList} title={t("Nothing logged yet")} />
          )}
          <ul className="grid gap-1.5">
            {s.audit.slice(0, 100).map((a) => (
              <li key={a.id} className="rounded-xl border-2 border-border bg-card p-2 text-sm">
                <strong>{a.action}</strong> · {a.entity}
                {a.detail && <> · {a.detail}</>}
                <br />
                <span className="text-muted-foreground">
                  {fmtDateTime(a.at, lang)} · {a.actor}
                </span>
              </li>
            ))}
          </ul>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function TaskRow({
  id,
  office,
  said,
  did,
  open,
  when,
}: {
  id: string;
  office: string;
  said: string;
  did: string;
  open: boolean;
  when: string;
}) {
  const { t, run } = useApp();
  const [text, setText] = useState("");
  return (
    <li
      className={`rounded-xl border-2 p-3 text-base ${open ? "border-accent-foreground" : "border-border"}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <strong>{office}</strong>
        <Pill tone={open ? "warn" : "ok"}>{open ? t("Open") : t("Closed")}</Pill>
        <span className="text-sm text-muted-foreground">{when}</span>
      </div>
      <p>
        <strong>{t("You said")}:</strong> {said}
      </p>
      {open ? (
        <form
          className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            run("resolveTask", id, text);
          }}
        >
          <TextInput
            aria-label={t("What did the office do?")}
            placeholder={t("What did the office do?")}
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <BigButton type="submit">{t("Close task")}</BigButton>
        </form>
      ) : (
        <p>
          <strong>{t("We did")}:</strong> {did}
        </p>
      )}
    </li>
  );
}

function CatalogEditor() {
  const { s, t, run } = useApp();
  const [officeId, setOfficeId] = useState(s.offices[0]?.id ?? "");
  const office = s.offices.find((o) => o.id === officeId);
  const [name, setName] = useState("");
  const [minutes, setMinutes] = useState("15");
  if (!office) return null;
  return (
    <div className="grid gap-4">
      <details>
        <summary>Add office</summary>
        <OfficeForm run={run} />
      </details>
      <Field label={t("Office")} htmlFor="cat-office">
        <SelectInput id="cat-office" value={officeId} onChange={(e) => setOfficeId(e.target.value)}>
          {s.offices.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </SelectInput>
      </Field>
      <Panel className="grid gap-3 sm:grid-cols-2">
        <Field label={t("Head")} htmlFor="cat-head">
          <TextInput
            id="cat-head"
            key={office.id + "head"}
            defaultValue={office.head}
            onBlur={(e) =>
              e.target.value !== office.head &&
              run("updateOffice", office.id, { head: e.target.value })
            }
          />
        </Field>
        <Field label={t("Contact")} htmlFor="cat-phone">
          <TextInput
            id="cat-phone"
            key={office.id + "phone"}
            defaultValue={office.phone}
            onBlur={(e) =>
              e.target.value !== office.phone &&
              run("updateOffice", office.id, { phone: e.target.value })
            }
          />
        </Field>
        <Field label={t("Opens")} htmlFor="cat-open">
          <TextInput
            id="cat-open"
            type="time"
            step={1800}
            key={office.id + "open"}
            defaultValue={office.open}
            onBlur={async (e) =>
              e.target.value !== office.open &&
              e.target.value &&
              (await run("updateOffice", office.id, { open: e.target.value }))
            }
          />
        </Field>
        <Field label={t("Closes")} htmlFor="cat-close">
          <TextInput
            id="cat-close"
            type="time"
            step={1800}
            key={office.id + "close"}
            defaultValue={office.close}
            onBlur={async (e) =>
              e.target.value !== office.close &&
              e.target.value &&
              (await run("updateOffice", office.id, { close: e.target.value }))
            }
          />
        </Field>
      </Panel>
      <Panel>
        <h2 className="mb-2 text-xl font-bold">{t("Services")}</h2>
        <ul className="grid gap-2">
          {office.services.map((x) => (
            <li
              key={x.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl bg-muted p-2 text-base"
            >
              <span className="min-w-0">
                <strong>{x.name}</strong> · {t("About {n} minutes", { n: x.minutes })}
              </span>
              <BigButton
                variant="outline"
                aria-label={t("Remove {name}", { name: x.name })}
                onClick={() => run("removeService", office.id, x.id)}
              >
                <Trash2 aria-hidden />
              </BigButton>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_7rem_auto] sm:items-end"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run("addService", office.id, name, Number(minutes) || 15)) setName("");
          }}
        >
          <Field label={t("New service")} htmlFor="cat-svc">
            <TextInput
              id="cat-svc"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label={t("Minutes")} htmlFor="cat-min">
            <TextInput
              id="cat-min"
              type="number"
              min={5}
              step={5}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
            />
          </Field>
          <BigButton type="submit">{t("Add service")}</BigButton>
        </form>
      </Panel>
    </div>
  );
}

function HolidayEditor({ today }: { today: string }) {
  const { s, t, lang, run } = useApp();
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const upcoming = s.holidays.filter((h) => h.date >= today);
  return (
    <div className="grid gap-4">
      <p className="text-base text-muted-foreground">
        {t("No one can book on these dates. Weekends are always closed.")}
      </p>
      <form
        className="grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-end"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run("addHoliday", { date, name })) {
            setDate("");
            setName("");
          } else toast.error(t("That date is already blocked."));
        }}
      >
        <Field label={t("Date")} htmlFor="h-date">
          <TextInput
            id="h-date"
            type="date"
            required
            min={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label={t("Reason")} htmlFor="h-name">
          <TextInput id="h-name" required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <BigButton type="submit">{t("Block this date")}</BigButton>
      </form>
      {upcoming.length === 0 && (
        <EmptyState icon={CalendarOff} title={t("No blocked dates ahead")} />
      )}
      <ul className="grid gap-2">
        {upcoming.map((h) => (
          <li
            key={h.date}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border-2 border-border bg-card p-3 text-base"
          >
            <span>
              <strong>{fmtDate(h.date, lang)}</strong> {h.date.slice(0, 4)} · {h.name}
            </span>
            <BigButton
              variant="outline"
              aria-label={t("Remove {name}", { name: h.name })}
              onClick={() => run("removeHoliday", h.date)}
            >
              <Trash2 aria-hidden />
            </BigButton>
          </li>
        ))}
      </ul>
    </div>
  );
}

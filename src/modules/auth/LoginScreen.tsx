import { useNavigate } from "@tanstack/react-router";
import {
  Building2,
  FileText,
  Inbox,
  LayoutDashboard,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { useApp } from "@/lib/store";
import type { Role } from "@/lib/types";
import { Field, PageHeader, SelectInput, roleHome } from "@/modules/shared/ui";

interface Choice {
  id: string;
  role: Role;
  registered: boolean;
  label: string;
  text: string;
  icon: LucideIcon;
}

const CHOICES: Choice[] = [
  {
    id: "guest",
    role: "public",
    registered: false,
    label: "My services",
    text: "Book, check in, track and answer surveys with your account",
    icon: UserRound,
  },

  {
    id: "frontdesk",
    role: "frontdesk",
    registered: false,
    label: "Front Desk",
    text: "Check in visitors and manage today's list",
    icon: Building2,
  },
  {
    id: "records",
    role: "records",
    registered: false,
    label: "Records Officer",
    text: "Encode, route and release documents",
    icon: FileText,
  },
  {
    id: "staff",
    role: "staff",
    registered: false,
    label: "Office Staff",
    text: "My Inbox: documents and visitors for my office",
    icon: Inbox,
  },
  {
    id: "admin",
    role: "admin",
    registered: false,
    label: "Admin",
    text: "Dashboard, catalog, partners and reports",
    icon: LayoutDashboard,
  },
];

export function LoginScreen() {
  const { t, s, session, setSession, sync } = useApp();
  const navigate = useNavigate();
  const current =
    session.role === "public" ? (session.registered ? "registered" : "guest") : session.role;

  return (
    <div>
      <PageHeader title={t("My workspaces")} subtitle={t("Choose a workspace for this session.")} />
      {sync.snapshot?.role === "admin" && (
        <div className="mb-4 max-w-sm">
          <Field label={t("Office (for Office Staff)")} htmlFor="staff-office">
            <SelectInput
              id="staff-office"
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
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {CHOICES.filter((c) =>
          sync.snapshot?.role === "admin" ? c.role !== "public" : c.role === sync.snapshot?.role,
        ).map((c) => (
          <li key={c.id}>
            <button
              type="button"
              aria-pressed={current === c.id}
              onClick={() => {
                setSession({ role: c.role, registered: c.registered });
                void navigate({ to: roleHome(c.role) });
              }}
              className="flex min-h-24 w-full items-center gap-3 rounded-2xl border-2 border-border bg-card p-4 text-left shadow-card focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-secondary"
            >
              <c.icon className="size-9 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0">
                <span className="block text-xl font-bold">{t(c.label)}</span>
                <span className="block text-sm text-muted-foreground">{t(c.text)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

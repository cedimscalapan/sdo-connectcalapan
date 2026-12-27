import { Link, type LinkProps } from "@tanstack/react-router";
import { ArrowLeft, Printer, ShieldAlert, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { ROLE_LABEL, useApp } from "@/lib/store";
import type { Priority, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  subtitle,
  back = true,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
}) {
  const { t } = useApp();
  return (
    <header className="page-heading mb-5">
      {back && (
        <Link
          to="/"
          className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden /> {t("Home")}
        </Link>
      )}
      <h1 className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
        {title}
      </h1>
      {subtitle && <p className="mt-2 max-w-2xl text-base text-muted-foreground">{subtitle}</p>}
    </header>
  );
}

export function Panel({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-6",
        className,
      )}
      {...props}
    />
  );
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-card px-5 py-10 text-center">
      <Icon className="size-10 rounded-xl bg-secondary p-2 text-primary" aria-hidden />
      <p className="text-lg font-bold">{title}</p>
      {text && <p className="max-w-sm text-base text-muted-foreground">{text}</p>}
      {children}
    </div>
  );
}

export type Tone = "info" | "warn" | "ok" | "bad" | "muted";
const TONES: Record<Tone, string> = {
  info: "bg-secondary text-secondary-foreground",
  warn: "bg-accent text-accent-foreground",
  ok: "bg-success/10 text-emerald-800",
  bad: "bg-destructive/10 text-red-800",
  muted: "bg-muted text-muted-foreground",
};

export function Pill({
  tone = "info",
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export const STATUS_TONE: Record<string, Tone> = {
  booked: "info",
  pending: "warn",
  confirmed: "info",
  declined: "bad",
  checked_in: "warn",
  being_served: "warn",
  complete: "ok",
  no_show: "muted",
  Received: "info",
  "In Transit": "warn",
  "For Action": "warn",
  "On Hold": "bad",
  Completed: "ok",
  "Ready for pickup": "ok",
  Released: "muted",
  Archived: "muted",
};

export const STATUS_LABEL: Record<string, string> = {
  booked: "Booked",
  pending: "Awaiting confirmation",
  confirmed: "Confirmed",
  declined: "Declined",
  checked_in: "Checked in",
  being_served: "Being served",
  complete: "Service complete",
  no_show: "No-show",
};

export function StatusPill({ status }: { status: string }) {
  const { t } = useApp();
  return <Pill tone={STATUS_TONE[status] ?? "info"}>{t(STATUS_LABEL[status] ?? status)}</Pill>;
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  none: "No priority",
  senior: "Senior citizen",
  pwd: "PWD",
  pregnant: "Pregnant",
};

export function PriorityPill({ priority }: { priority: Priority }) {
  const { t } = useApp();
  if (priority === "none") return null;
  return (
    <Pill tone="warn">
      <ShieldAlert className="size-3.5" aria-hidden /> {t("Priority")}:{" "}
      {t(PRIORITY_LABEL[priority])}
    </Pill>
  );
}

export function Field({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export const inputClass =
  "h-12 w-full rounded-xl border border-input bg-card px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/20";

export function TextInput({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(inputClass, className)} {...props} />;
}

export function SelectInput({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(inputClass, "pr-8", className)} {...props} />;
}

export function TextArea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(inputClass, "h-auto min-h-24 py-2", className)} {...props} />;
}

/** Large touch-friendly button used across the app. */
export function BigButton({ className, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button
      className={cn(
        "min-h-12 h-auto whitespace-normal rounded-xl px-5 py-3 text-base font-bold [&_svg]:size-5",
        className,
      )}
      {...props}
    />
  );
}

export function PrintButton({ label }: { label: string }) {
  return (
    <BigButton
      type="button"
      variant="outline"
      onClick={() => window.print()}
      className="print:hidden"
    >
      <Printer aria-hidden /> {label}
    </BigButton>
  );
}

const ROLE_HOME: Record<Role, NonNullable<LinkProps["to"]>> = {
  public: "/",
  frontdesk: "/front-desk",
  records: "/records",
  staff: "/inbox",
  admin: "/admin",
};
export const roleHome = (role: Role) => ROLE_HOME[role];

/** Each role sees only its own screens. Others get a friendly way out. */
export function RoleGate({ allow, children }: { allow: Role[]; children: ReactNode }) {
  const { session, t } = useApp();
  if (allow.includes(session.role)) return <>{children}</>;
  return (
    <EmptyState
      icon={ShieldAlert}
      title={t("This screen is for {roles}", {
        roles: allow.map((r) => t(ROLE_LABEL[r])).join(", "),
      })}
      text={t("You are signed in as {role}. Ask an administrator if you need access.", {
        role: t(ROLE_LABEL[session.role]),
      })}
    >
      <BigButton asChild className="mt-2">
        <Link to="/login">{t("My workspaces")}</Link>
      </BigButton>
    </EmptyState>
  );
}

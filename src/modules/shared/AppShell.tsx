import { Link, useRouterState, useSearch, type LinkProps } from "@tanstack/react-router";
import {
  Building2,
  CalendarPlus,
  FileSearch,
  FileText,
  Home,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  MapPinned,
  QrCode,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ROLE_LABEL, useApp } from "@/lib/store";
import type { Role } from "@/lib/types";

export function Logo() {
  return (
    <svg viewBox="0 0 64 64" className="size-10 shrink-0" aria-hidden>
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <path
        d="M20 44 32 20l12 24"
        fill="none"
        className="stroke-primary-foreground"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="20" r="8" className="fill-accent" />
      <circle cx="20" cy="44" r="6" className="fill-primary-foreground" />
      <circle cx="44" cy="44" r="6" className="fill-primary-foreground" />
    </svg>
  );
}

interface MenuItem {
  to: NonNullable<LinkProps["to"]>;
  label: string;
  icon: LucideIcon;
}

const DIRECTORY: MenuItem = { to: "/directory", label: "Find an office", icon: MapPinned };

/** Each role sees only its own menu. */
export const MENUS: Record<Role, MenuItem[]> = {
  public: [
    { to: "/", label: "Home", icon: Home },
    { to: "/book", label: "Book", icon: CalendarPlus },
    { to: "/check-in", label: "Check in", icon: QrCode },
    { to: "/documents", label: "Track document", icon: FileSearch },
    DIRECTORY,
  ],
  frontdesk: [{ to: "/front-desk", label: "Front Desk", icon: Building2 }, DIRECTORY],
  records: [{ to: "/records", label: "Records", icon: FileText }, DIRECTORY],
  staff: [{ to: "/inbox", label: "My Inbox", icon: Inbox }, DIRECTORY],
  admin: [{ to: "/admin", label: "Dashboard", icon: LayoutDashboard }, DIRECTORY],
};

export function LoadingShell() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-center">
      <Logo />
      <p className="text-xl font-bold text-foreground">SDO-ConnectCalapan</p>
      <p className="text-base text-muted-foreground">Loading…</p>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, session, setSession, me, s, sync } = useApp();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const search = useSearch({ strict: false });
  const kiosk = pathname === "/survey" && search.kiosk === true;
  const menu = [
    ...MENUS[session.role],
    ...(me ? [{ to: "/account", label: "My account", icon: UserRound } satisfies MenuItem] : []),
  ];
  const unread = me
    ? s.notifications.filter((n) => n.personId === me.id && !n.read && n.channel === "in-app")
        .length
    : 0;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:font-bold focus:text-accent-foreground"
      >
        {t("Skip to content")}
      </a>
      <header className="border-b-4 border-accent bg-primary text-primary-foreground print:hidden">
        <div className="mx-auto grid w-full max-w-4xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-3">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2 rounded-lg focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-accent"
          >
            <Logo />
            <span className="min-w-0">
              <span className="block truncate text-lg font-bold leading-tight">
                SDO-ConnectCalapan
              </span>
              <span className="block truncate text-sm opacity-90">
                {t("DepEd Schools Division Office · Calapan City")}
              </span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setSession({ lang: lang === "en" ? "fil" : "en" })}
              aria-label={t("Switch language")}
              className="flex h-10 items-center rounded-full border-2 border-primary-foreground/60 text-sm font-bold focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-accent"
            >
              <span
                className={
                  lang === "en"
                    ? "rounded-full bg-accent px-2.5 py-1.5 text-accent-foreground"
                    : "px-2.5 py-1.5"
                }
              >
                EN
              </span>
              <span
                className={
                  lang === "fil"
                    ? "rounded-full bg-accent px-2.5 py-1.5 text-accent-foreground"
                    : "px-2.5 py-1.5"
                }
              >
                FIL
              </span>
            </button>
          </div>
        </div>
        {!kiosk && (
          <div className="mx-auto flex w-full max-w-4xl items-center gap-2 px-4 pb-2 text-sm">
            <span className="truncate">
              {t("Role")}: <strong>{t(ROLE_LABEL[session.role])}</strong>
              {session.role === "public" && <> · {me ? me.name : t("Guest")}</>}
            </span>
            <Link
              to="/login"
              className="ml-auto shrink-0 rounded-full bg-primary-foreground px-3 py-1 font-bold text-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-accent"
            >
              {t("Switch role")}
            </Link>
          </div>
        )}
      </header>

      {!kiosk && (
        <nav aria-label={t("Main menu")} className="border-b-2 border-border bg-card print:hidden">
          <ul className="mx-auto flex w-full max-w-4xl gap-1 overflow-x-auto px-2 py-1.5">
            {menu.map((item) => (
              <li key={item.label} className="shrink-0">
                <Link
                  to={item.to}
                  activeOptions={{ exact: true }}
                  className="flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-base font-bold text-foreground hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring data-[status=active]:bg-primary data-[status=active]:text-primary-foreground"
                >
                  <item.icon className="size-5" aria-hidden />
                  {t(item.label)}
                  {item.to === "/account" && unread > 0 && (
                    <span className="rounded-full bg-accent px-1.5 text-sm text-accent-foreground">
                      {unread}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <section aria-label="Shared demo sync" className="border-b border-border bg-secondary px-4 py-2 text-sm print:hidden">
        <div className="mx-auto max-w-4xl" role="status" aria-live="polite">
          <strong>{!sync.online ? "Offline" : sync.busy ? "Syncing" : sync.pending ? "Pending sync" : "Shared demo connected"}</strong>
          {" · "}{sync.pending ? `${sync.pending} pending change(s). Results are provisional until synced.` : "Dummy data only. Everyone can switch roles and edit shared records."}
          {!sync.online && " Offline changes stay on this device until it reconnects."}
          {sync.error && <p role="alert" className="mt-1 font-bold">{sync.error}</p>}
          <button type="button" className="mr-4 mt-1 min-h-9 font-bold underline" onClick={() => void sync.retry()}>Retry sync</button>
          {sync.conflict && <button type="button" className="min-h-9 font-bold underline" onClick={() => void sync.discard()}>Discard pending changes and reload</button>}
        </div>
      </section>

      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-4 pb-28 pt-5 print:p-0">
        {children}
      </main>

      <footer className="border-t-2 border-border bg-card print:hidden">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-4 pr-40 text-base">
          <Link to="/paper-form" className="font-bold text-primary underline underline-offset-4">
            {t("Paper fallback form")}
          </Link>
          {!kiosk && (
            <>
              <Link to="/survey" className="font-bold text-primary underline underline-offset-4">
                {t("Survey")}
              </Link>
              <Link to="/partners" className="font-bold text-primary underline underline-offset-4">
                {t("Partners")}
              </Link>
            </>
          )}
          <p className="w-full text-sm text-muted-foreground">
            {t("Demo prototype. All names and records are dummy data.")}
          </p>
        </div>
      </footer>

      <HelpButton />
    </div>
  );
}

function HelpButton() {
  const { t } = useApp();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="fixed bottom-4 right-4 z-40 flex h-12 items-center gap-2 rounded-full border-2 border-accent-foreground bg-accent px-4 text-base font-bold text-accent-foreground shadow-card focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring print:hidden"
        >
          <LifeBuoy className="size-5" aria-hidden /> {t("Need help?")}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl">{t("Need help?")}</DialogTitle>
          <DialogDescription className="text-base text-foreground">
            {t("You can always get help from a person.")}
          </DialogDescription>
        </DialogHeader>
        <ul className="grid gap-3 text-base">
          <li className="rounded-xl bg-secondary p-3">
            <strong>{t("Front Desk")}</strong>
            <br />
            {t("Ground floor, main entrance. Monday to Friday, 8:00 AM to 5:00 PM.")}
          </li>
          <li className="rounded-xl bg-secondary p-3">
            <strong>{t("Call or text")}</strong>
            <br />
            (043) 555-0100 · 0917 555 0100
          </li>
          <li className="rounded-xl bg-secondary p-3">
            <strong>{t("No phone or internet?")}</strong>
            <br />
            {t("Ask the Front Desk for a paper form, or print one here.")}{" "}
            <Link to="/paper-form" className="font-bold text-primary underline underline-offset-4">
              {t("Paper fallback form")}
            </Link>
          </li>
        </ul>
      </DialogContent>
    </Dialog>
  );
}

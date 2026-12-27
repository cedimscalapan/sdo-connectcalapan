import { Link, useRouterState, useSearch, type LinkProps } from "@tanstack/react-router";
import {
  Building2,
  RefreshCw,
  Wifi,
  WifiOff,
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
    ...(session.role === "public" && sync.snapshot?.email
      ? [{ to: "/account", label: "My account", icon: UserRound } satisfies MenuItem]
      : []),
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
      <header className="sticky top-0 z-30 border-b border-border bg-card text-foreground print:hidden">
        <div className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 sm:px-6">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2 rounded-lg focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-accent"
          >
            <Logo />
            <span className="min-w-0">
              <span className="block truncate text-base font-bold leading-tight tracking-tight text-primary sm:text-lg">
                SDO-ConnectCalapan
              </span>
              <span className="mt-1 block truncate text-xs text-muted-foreground sm:text-sm">
                {t("DepEd Schools Division Office · Calapan City")}
              </span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setSession({ lang: lang === "en" ? "fil" : "en" })}
              aria-label={t("Switch language")}
              className="flex h-10 items-center rounded-full border border-border bg-muted text-sm font-bold focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-accent"
            >
              <span
                className={
                  lang === "en"
                    ? "rounded-full bg-primary px-2.5 py-1.5 text-primary-foreground"
                    : "px-2.5 py-1.5"
                }
              >
                EN
              </span>
              <span
                className={
                  lang === "fil"
                    ? "rounded-full bg-primary px-2.5 py-1.5 text-primary-foreground"
                    : "px-2.5 py-1.5"
                }
              >
                FIL
              </span>
            </button>
          </div>
        </div>
        {!kiosk && (
          <div className="mx-auto flex w-full max-w-5xl items-center gap-2 px-4 pb-3 text-xs sm:px-6 sm:text-sm">
            <span className="min-w-0 truncate rounded-full bg-secondary px-3 py-1 text-secondary-foreground">
              {t("Role")}: <strong>{t(ROLE_LABEL[session.role])}</strong>
              {session.role === "public" && (
                <> · {me?.name ?? sync.snapshot?.email ?? t("Guest")}</>
              )}
            </span>
            <Link
              to="/login"
              className="ml-auto shrink-0 rounded-full border border-border px-3 py-1.5 font-semibold text-primary hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-accent"
            >
              {sync.snapshot?.email ? "Workspaces" : "Sign in"}
            </Link>
          </div>
        )}
      </header>

      {!kiosk && (
        <nav
          aria-label={t("Main menu")}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-card md:static md:border-b md:border-t-0 md:pb-0 md:shadow-none print:hidden"
        >
          <ul className="mx-auto flex w-full max-w-5xl gap-0.5 px-1 py-2 md:gap-1 md:px-6">
            {menu.map((item) => (
              <li key={item.label} className="min-w-0 flex-1 md:flex-none">
                <Link
                  to={item.to}
                  activeOptions={{ exact: true }}
                  className="relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[0.65rem] font-semibold leading-tight text-muted-foreground hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring data-[status=active]:bg-secondary data-[status=active]:text-primary md:flex-row md:gap-2 md:px-4 md:text-sm"
                >
                  <item.icon className="size-5" aria-hidden />
                  <span className="text-center">{t(item.label)}</span>
                  {item.to === "/account" && unread > 0 && (
                    <span className="absolute right-1 top-0 rounded-full bg-accent px-1.5 text-[0.65rem] text-accent-foreground md:static">
                      {unread}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <section
        aria-live="polite"
        className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pt-4 text-xs text-muted-foreground sm:px-6 print:hidden"
      >
        <span className={`flex min-w-0 items-center gap-2 ${sync.error ? "text-destructive" : ""}`}>
          {sync.online ? (
            <Wifi className="size-3.5 shrink-0" aria-hidden />
          ) : (
            <WifiOff className="size-3.5 shrink-0" aria-hidden />
          )}
          {sync.error ||
            (sync.pending
              ? t("Saving…")
              : sync.online
                ? t("Online")
                : t("Offline — check your connection"))}
        </span>
        <button
          type="button"
          className="flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 font-semibold text-primary hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
          onClick={() => void sync.retry()}
        >
          <RefreshCw
            className={`size-3.5 ${sync.pending ? "animate-spin motion-reduce:animate-none" : ""}`}
            aria-hidden
          />{" "}
          {t("Refresh")}
        </button>
      </section>

      <main
        id="main"
        className="mx-auto w-full max-w-5xl min-w-0 flex-1 px-4 pb-12 pt-5 sm:px-6 sm:pt-7 print:p-0"
      >
        {children}
      </main>

      <footer className="border-t border-border bg-card pb-24 md:pb-0 print:hidden">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-5 gap-y-3 px-4 py-5 text-sm sm:px-6">
          <Link
            to="/paper-form"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            {t("Paper fallback form")}
          </Link>
          {!kiosk && (
            <>
              <Link
                to="/survey"
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                {t("Survey")}
              </Link>
              <Link
                to="/partners"
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                {t("Partners")}
              </Link>
            </>
          )}
          <HelpButton />
          <p className="w-full border-t border-border pt-3 text-xs text-muted-foreground">
            {t("SDO ConnectCalapan")}
          </p>
        </div>
      </footer>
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
          className="ml-auto flex min-h-11 items-center gap-2 rounded-xl bg-secondary px-3 text-sm font-semibold text-secondary-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring print:hidden"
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
            <Link
              to="/paper-form"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              {t("Paper fallback form")}
            </Link>
          </li>
        </ul>
      </DialogContent>
    </Dialog>
  );
}

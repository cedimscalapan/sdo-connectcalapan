import { AccountControls } from "@/lib/records";
import { Link, useRouterState, useSearch, type LinkProps } from "@tanstack/react-router";
import {
  Layers,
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
  return <img alt="" className="size-12 shrink-0 rounded-full" src="/sdo-calapan.jpg" />;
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
    { to: "/documents", label: "Documents", icon: FileSearch },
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
      <p className="text-xl font-bold text-foreground">SDO ConnectCalapan</p>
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
    ...(sync.snapshot?.role === "admin"
      ? [{ to: "/login", label: "Workspaces", icon: Layers } satisfies MenuItem]
      : []),
    ...(session.role === "public" && sync.snapshot?.email
      ? [{ to: "/account", label: "My account", icon: UserRound } satisfies MenuItem]
      : []),
  ];
  const unread = me
    ? s.notifications.filter((n) => n.personId === me.id && !n.read && n.channel === "in-app")
        .length
    : 0;

  return (
    <div className="portal flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:font-bold focus:text-accent-foreground"
      >
        {t("Skip to content")}
      </a>
      <aside className="portal-sidebar print:hidden">
        <Link to="/" className="sidebar-brand" aria-label="SDO ConnectCalapan home">
          <Logo />
          <strong>SDO ConnectCalapan</strong>
          <small>Serve · Connect · Empower</small>
        </Link>
        <nav aria-label={t("Main menu")}>
          {menu.map((item) => (
            <Link key={item.label} to={item.to} activeOptions={{ exact: true }}>
              <item.icon className="size-5" aria-hidden /> <span>{t(item.label)}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-help"><LifeBuoy className="size-5" /> <span>Need help?<small>We’re here for you.</small></span></div>
      </aside>
      <div className="portal-content">
      <header className="sticky top-0 z-30 border-b border-border bg-card text-foreground print:hidden">
        <div className="mx-auto flex w-full max-w-7xl justify-between items-center gap-3 px-4 sm:px-6">
          <Link
            to="/"
            aria-label="SDO ConnectCalapan home"
            className="brand-link flex min-w-0 items-center gap-2 rounded-lg focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-accent"
          >
            <Logo />
            <span className="brand-name">SDO ConnectCalapan</span>
          </Link>{" "}
          {!kiosk && sync.snapshot?.email && (
            <nav
              aria-label={t("Main menu")}
              className="portal-nav fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-card lg:static lg:border-b-0 lg:border-t-0 lg:pb-0 lg:shadow-none print:hidden"
            >
              <ul className="mx-auto flex w-full max-w-5xl gap-0.5 px-1 py-2 lg:gap-1 lg:px-0">
                {menu.map((item) => (
                  <li key={item.label} className="min-w-0 flex-1 lg:flex-none">
                    <Link
                      to={item.to}
                      activeOptions={{ exact: true }}
                      className="relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[0.65rem] font-semibold leading-tight text-muted-foreground hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring data-[status=active]:bg-secondary data-[status=active]:text-primary lg:flex-row lg:gap-1.5 lg:px-2.5 lg:text-sm"
                    >
                      <item.icon className="size-5" aria-hidden />
                      <span className="text-center xl:hidden">
                        {lang === "fil" && item.to === "/book"
                          ? "Iskedyul"
                          : t(
                              item.to === "/account"
                                ? "Account"
                                : item.to === "/directory"
                                  ? "Offices"
                                  : item.to === "/documents"
                                    ? "Files"
                                    : item.label,
                            )}
                      </span>
                      <span className="hidden xl:inline">{t(item.label)}</span>
                      {item.to === "/account" && unread > 0 && (
                        <span className="absolute right-1 top-0 rounded-full bg-accent px-1.5 text-[0.65rem] text-accent-foreground lg:static">
                          {unread}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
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
            {sync.snapshot?.email ? (
              <AccountControls email={sync.snapshot.email} role={t(ROLE_LABEL[session.role])} />
            ) : (
              <Link
                to="/"
                className="rounded-lg bg-primary px-3 py-2 font-semibold text-white text-sm"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      {(sync.error || sync.pending > 0 || !sync.online) && (
        <section
          aria-live="polite"
          className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pt-4 text-xs text-muted-foreground sm:px-6 print:hidden"
        >
          <span
            className={`flex min-w-0 items-center gap-2 ${sync.error ? "text-destructive" : ""}`}
          >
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
      )}

      <main
        id="main"
        className="mx-auto w-full max-w-5xl min-w-0 flex-1 px-4 pb-12 pt-6 sm:px-6 sm:pt-7 print:p-0"
      >
        {children}
      </main>

      <footer className="border-t border-border bg-card pb-24 lg:pb-0 print:hidden">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-5 gap-y-3 px-4 py-5 text-sm sm:px-6">
          <Link
            to="/paper-form"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            {t("Paper fallback form")}
          </Link>
          {!kiosk &&
            pathname !== "/" &&
            sync.snapshot?.role === "public" &&
            sync.snapshot.email && (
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
          <button
            className="inline-flex items-center gap-2 py-2 text-primary"
            onClick={() => void sync.retry()}
          >
            <RefreshCw size={16} />
            {t("Refresh")}
          </button>
          <HelpButton />
        </div>
      </footer>
      </div>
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

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { Ctx, Out } from "./actions";
import { translate, type T } from "./i18n";
import { newToken } from "./qr";
import { registerOfflinePages } from "./offline-pages";
import { useDemoSync } from "./use-demo-sync";
import type { Lang, Person, Role, State } from "./types";

export interface Session {
  role: Role;
  /** Public only: guest (false) or the registered demo user (true). */
  registered: boolean;
  lang: Lang;
  /** Office Staff only: the office they work in. */
  officeId: string;
}

export const ROLE_LABEL: Record<Role, string> = {
  public: "Public",
  frontdesk: "Front Desk",
  records: "Records Officer",
  staff: "Office Staff",
  admin: "Admin",
};

interface App {
  s: State;
  session: Session;
  setSession: (patch: Partial<Session>) => void;
  /** Runs one rule from lib/actions and stores the new state. */
  run: <R>(fn: (s: State, ctx: Ctx) => Out<R>) => R;
  t: T;
  lang: Lang;
  /** The registered demo user, or null for guests and staff. */
  me: Person | null;
  sync: ReturnType<typeof useDemoSync>;
}

const AppContext = createContext<App | null>(null);

/** Shared dummy records with an IndexedDB outbox; sessions remain device-local. */
export function AppProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const sync = useDemoSync();
  const state = sync.state;
  useEffect(() => { void registerOfflinePages().catch(() => undefined); }, []);
  const [session, setFull] = useState<Session>({
    role: "public",
    registered: false,
    lang: "en",
    officeId: "personnel",
  });

  useEffect(() => {
    document.documentElement.lang = session.lang === "fil" ? "fil" : "en";
  }, [session.lang]);

  const setSession = useCallback(
    (patch: Partial<Session>) => setFull((prev) => ({ ...prev, ...patch })),
    [],
  );

  const me = useMemo(
    () =>
      state && session.role === "public" && session.registered
        ? (state.people.find((p) => p.registered) ?? null)
        : null,
    [state, session.role, session.registered],
  );

  const actor = useMemo(() => {
    if (session.role === "public") return me ? me.name : "Guest";
    if (session.role === "staff") {
      const office = state?.offices.find((o) => o.id === session.officeId);
      return `${ROLE_LABEL.staff} · ${office?.name ?? session.officeId}`;
    }
    return ROLE_LABEL[session.role];
  }, [session.role, session.officeId, me, state?.offices]);

  const run = useCallback(
    <R,>(fn: (s: State, ctx: Ctx) => Out<R>): R => {
      return sync.run(fn, { now: Date.now(), actor, token: newToken() });
    },
    [actor, sync.run],
  );

  const t = useCallback<T>((text, params) => translate(session.lang, text, params), [session.lang]);

  if (!state) return <>{fallback}{sync.error && <div className="fixed bottom-4 left-4 right-4 rounded-xl border-2 bg-card p-4" role="alert">{sync.error}<button className="ml-3 underline" onClick={() => void sync.retry()}>Retry</button></div>}</>;
  return (
    <AppContext.Provider value={{ s: state, session, setSession, run, t, lang: session.lang, me, sync }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): App {
  const app = useContext(AppContext);
  if (!app) throw new Error("useApp must be used inside AppProvider");
  return app;
}

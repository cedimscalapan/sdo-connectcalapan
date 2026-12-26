import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { translate, type T } from "./i18n";
import { OperatorGate, useRecords } from "./records";
import { OfficeForm } from "./OfficeForm";
import type { Lang, Person, Role, State } from "./types";

export interface Session {
  role: Role;
  /** Public only: guest (false) or the account owner (true). */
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
  run: ReturnType<typeof useRecords>["run"];
  t: T;
  lang: Lang;
  /** The account owner, or null for guests and staff. */
  me: Person | null;
  sync: ReturnType<typeof useRecords>;
}

const AppContext = createContext<App | null>(null);

export function AppProvider(props: { children: ReactNode; fallback: ReactNode }) {
  return (
    <OperatorGate>
      <Workspace {...props} />
    </OperatorGate>
  );
}
function Workspace({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const sync = useRecords();
  const state = sync.state;
  const [prefs, setFull] = useState<Session>({
    role: "public",
    registered: false,
    lang: "en",
    officeId: "",
  });

  const access = sync.snapshot;
  const session = {
    ...prefs,
    role:
      access?.role === "admin"
        ? prefs.registered
          ? prefs.role
          : "admin"
        : (access?.role ?? "public"),
    officeId: access?.officeId ?? prefs.officeId,
    registered: Boolean(access?.email),
  };
  useEffect(() => {
    document.documentElement.lang = session.lang === "fil" ? "fil" : "en";
  }, [session.lang]);

  useEffect(() => {
    if (state?.offices.length && !state.offices.some((o) => o.id === session.officeId))
      setFull((prev) => ({ ...prev, officeId: state.offices[0]!.id }));
  }, [state, session.officeId]);
  const setSession = useCallback(
    (patch: Partial<Session>) =>
      setFull((prev) => ({ ...prev, ...patch, registered: prev.registered || !!patch.role })),
    [],
  );

  const me = useMemo(
    () =>
      state && access?.role === "public" && session.role === "public" && session.registered
        ? (state.people.find((p) => p.registered) ?? null)
        : null,
    [state, session.role, session.registered, access?.role],
  );

  const run = sync.run;
  const t = useCallback<T>((text, params) => translate(session.lang, text, params), [session.lang]);

  if (!state)
    return (
      <>
        {fallback}
        {sync.error && (
          <div
            className="fixed bottom-4 left-4 right-4 rounded-xl border-2 bg-card p-4"
            role="alert"
          >
            {sync.error}
            <button className="ml-3 underline" onClick={() => void sync.retry()}>
              Retry
            </button>
          </div>
        )}
      </>
    );
  return (
    <AppContext.Provider
      value={{ s: state, session, setSession, run, t, lang: session.lang, me, sync }}
    >
      {state.offices.length ? (
        children
      ) : (
        <main className="mx-auto max-w-lg p-6">
          <h1 className="text-2xl font-bold">Set up the Records office</h1>
          <OfficeForm run={run} first />
        </main>
      )}
    </AppContext.Provider>
  );
}

export function useApp(): App {
  const app = useContext(AppContext);
  if (!app) throw new Error("useApp must be used inside AppProvider");
  return app;
}

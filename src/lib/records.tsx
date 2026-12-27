import { createClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { State, Role, Doc } from "./types";
import type * as Actions from "./actions";
import {
  Building2,
  CalendarPlus,
  Eye,
  EyeOff,
  FileSearch,
  ArrowRight,
  MapPinned,
} from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
const url = import.meta.env["VITE_SDO_URL"],
  key = import.meta.env["VITE_SDO_PUBLISHABLE_KEY"];
const db = createClient(url, key, { auth: { persistSession: false, detectSessionInUrl: false } });
export async function request(cmd: string, args: unknown[] = [], file?: File) {
  const {
    data: { session },
  } = await db.auth.getSession();
  const json = JSON.stringify({ cmd, args });
  const form = new FormData();
  if (file) {
    form.set("file", file);
    form.set("request", json);
  }
  const response = await fetch(url + "/functions/v1/sdo-portal", {
    method: "POST",
    headers: {
      apikey: key,
      ...(session ? { Authorization: "Bearer " + session.access_token } : {}),
      ...(!file ? { "Content-Type": "application/json" } : {}),
    },
    body: file ? form : json,
  });
  const data = await response.json();
  if (response.status === 401 && session) await db.auth.signOut({ scope: "local" });
  if (!response.ok) throw Error(data.error || "Could not complete your request.");
  return data;
}
export function Attachment({ doc }: { doc: Doc }) {
  if (!doc.filePath) return null;
  return (
    <button
      type="button"
      className="break-all text-primary underline"
      onClick={async () => {
        try {
          const { result } = await request("download", [doc.id]);
          window.location.assign(result);
        } catch {
          toast.error("File unavailable or access denied.");
        }
      }}
    >
      Download {doc.fileName}
    </button>
  );
}
export function OperatorGate({ children }: { children: ReactNode }) {
  const [changing, setChanging] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [user, setUser] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_, session) => setUser(session?.user.id ?? ""));
    return () => data.subscription.unsubscribe();
  }, []);
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (!user && path === "/directory") return <div key="directory">{children}</div>;
  if (user)
    return (
      <div key={user}>
        <div className="border-b border-border bg-secondary px-4 py-1.5 text-center text-xs text-secondary-foreground print:hidden">
          <button
            className="underline"
            onClick={() => {
              setChanging(!changing);
              setMessage("");
            }}
          >
            Change password
          </button>{" "}
          ·{" "}
          <button
            className="underline"
            onClick={() => {
              if (confirm("Sign out of this account?"))
                void db.auth.signOut({ scope: "local" }).then(() => window.location.replace("/"));
            }}
          >
            Sign out
          </button>
        </div>
        {changing && (
          <form
            className="mx-auto grid max-w-md gap-3 p-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const fields = new FormData(form);
              const password = String(fields.get("password"));
              if (password !== fields.get("again")) {
                setMessage("Passwords do not match.");
                return;
              }
              const { error } = await db.auth.updateUser({ password });
              if (!error) form.reset();
              setMessage(error ? error.message : "Password updated.");
            }}
          >
            <label>
              New password (12–72 characters)
              <input
                className="block w-full rounded border p-3"
                required
                minLength={12}
                maxLength={72}
                type="password"
                autoComplete="new-password"
                name="password"
              />
            </label>
            <label>
              Confirm password
              <input
                className="block w-full rounded border p-3"
                required
                type="password"
                autoComplete="new-password"
                name="again"
              />
            </label>
            <button className="rounded bg-primary text-primary-foreground p-3">
              Save password
            </button>
            <p role="status">{message}</p>
          </form>
        )}
        {children}
      </div>
    );
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 sm:p-8">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-border bg-card shadow-card lg:grid-cols-2">
        <section className="relative flex flex-col justify-between overflow-hidden bg-primary px-6 py-7 text-primary-foreground sm:p-10">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-28 -top-28 size-80 rounded-full border-[40px] border-primary-foreground/5"
          />
          <div className="relative">
            <p className="mb-7 flex items-center gap-3 text-sm font-bold">
              <Building2 className="size-7" aria-hidden /> SDO-ConnectCalapan
            </p>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary-foreground/70">
              Schools Division Office · Calapan City
            </p>
            <h1 className="mt-3 max-w-sm text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Your next visit,
              <br />
              made simpler.
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-primary-foreground/80">
              Plan your visit, follow your documents, and find the right office — all in one place.
            </p>
          </div>
          <ul className="relative mt-9 hidden gap-5 lg:grid">
            {[
              {
                icon: CalendarPlus,
                title: "Plan ahead",
                text: "Choose an office and a convenient time.",
              },
              {
                icon: FileSearch,
                title: "Stay informed",
                text: "Follow your document with its tracking number.",
              },
              {
                icon: MapPinned,
                title: "Find your way",
                text: "See office locations and directions.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-foreground/10">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="block text-xs text-primary-foreground/75">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="px-6 py-8 sm:p-10 lg:py-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Welcome to SDO ConnectCalapan
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight">Welcome back</h2>
          <p className="mb-7 mt-2 text-sm text-muted-foreground">
            Sign in to book a visit, track documents or manage office work.
          </p>
          <form
            className="grid gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const fields = new FormData(e.currentTarget);
              setMessage("Signing in…");
              const { error } = await db.auth.signInWithPassword({
                email: String(fields.get("email")),
                password: String(fields.get("password")),
              });
              setMessage(error ? "Sign-in failed. Check your credentials and connection." : "");
            }}
          >
            <label className="grid gap-2 text-sm font-semibold">
              Email
              <input
                className="h-12 w-full rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground focus-visible:outline-hidden focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/20"
                type="email"
                name="email"
                required
                autoComplete="username"
              />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              Password
              <span className="relative">
                <input
                  className="h-12 w-full rounded-xl border border-input bg-card pl-3 pr-12 text-base font-normal text-foreground focus-visible:outline-hidden focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/20"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-1 top-1 flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                >
                  {showPassword ? (
                    <EyeOff className="size-5" aria-hidden />
                  ) : (
                    <Eye className="size-5" aria-hidden />
                  )}
                </button>
              </span>
            </label>
            <button className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary p-3 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring">
              Sign in <ArrowRight className="size-4" aria-hidden />
            </button>
            <p className="text-sm text-muted-foreground">
              Contact your administrator to get an account.
            </p>
            <p role="status" className="text-sm text-muted-foreground">
              {message}
            </p>
          </form>
          <div className="mt-5 border-t border-border pt-5">
            <Link
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-3 text-center text-sm font-semibold text-primary hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              to="/directory"
            >
              <MapPinned className="size-4 shrink-0" aria-hidden /> Browse offices without signing
              in
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
type Snapshot = {
  state: State;
  revision: number;
  role: Role;
  officeId: string | null;
  email: string | null;
};
type Commands = {
  [
    K in keyof typeof Actions as ReturnTypeSafe<(typeof Actions)[K]> extends Actions.Out<unknown>
      ? K
      : never
  ]: ReturnTypeSafe<(typeof Actions)[K]>;
};
type ReturnTypeSafe<T> = T extends (...args: any[]) => infer R ? R : unknown;
export function useRecords() {
  const [snapshot, set] = useState<Snapshot | null>(null);
  const [pending, count] = useState(0);
  const [error, setError] = useState("");
  const [online, setOnline] = useState(true);
  const inFlight = useRef(false);
  const apply = (r: Snapshot) => set((old) => (!old || old.revision <= r.revision ? r : old));
  const retry = useCallback(async () => {
    if (inFlight.current) return;
    setOnline(navigator.onLine);
    try {
      apply(await request("read"));
      setError("");
    } catch {
      setError("Unable to refresh. Check your connection and sign in again if needed.");
    }
  }, []);
  useEffect(() => {
    void retry();
    window.addEventListener("focus", retry);
    window.addEventListener("online", retry);
    window.addEventListener("offline", retry);
    const timer = setInterval(() => {
      if (!document.hidden) void retry();
    }, 60000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", retry);
      window.removeEventListener("online", retry);
      window.removeEventListener("offline", retry);
    };
  }, [retry]);
  const run = useCallback(
    async <K extends keyof Commands>(
      cmd: K,
      ...args: unknown[]
    ): Promise<Commands[K]["result"] | null> => {
      if (inFlight.current) {
        toast.info("Wait for the current save to finish.");
        return null;
      }
      inFlight.current = true;
      count(1);
      const file = args.at(-1) instanceof File ? (args.pop() as File) : undefined;
      try {
        const data = await request(cmd, args, file);
        apply(data);
        setError("");
        return data.result;
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Save failed.";
        setError(msg);
        toast.error(msg);
        return null;
      } finally {
        inFlight.current = false;
        count(0);
      }
    },
    [],
  );
  return {
    state: snapshot?.state,
    snapshot,
    run,
    retry,
    pending,
    busy: pending > 0,
    online,
    error,
  };
}

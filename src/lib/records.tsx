import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { UserRound, LogOut } from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { State, Role, Doc } from "./types";
import type * as Actions from "./actions";
import {
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  LoaderCircle,
  ChevronRight,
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
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [user, setUser] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    setReady(true);
    const { data } = db.auth.onAuthStateChange((_, session) => setUser(session?.user.id ?? ""));
    return () => data.subscription.unsubscribe();
  }, []);
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (!user && path === "/directory") return <div key="directory">{children}</div>;
  if (user) return <div key={user}>{children}</div>;
  return (
    <main className="entry">
      <div className="entry-frame">
        <section className="coast">
          <div className="wordmark">
            <p className="deped-mark">DepEd <strong>MATATAG</strong></p>
            <img
              src="/sdo-calapan.jpg"
              width="112"
              height="112"
              alt="Schools Division of Calapan City seal"
            />
            <div>
              <h1>SDO <em>Connect</em>Calapan</h1>
              <p>Schools Division of Calapan City</p>
            </div>
          </div>
          <div className="mission-grid" aria-label="Our service commitments">
            <span>▣<small>Quality<br />Education</small></span>
            <span>♟<small>Stronger<br />Partnerships</small></span>
            <span>⚙<small>Innovative<br />Service</small></span>
            <span>♢<small>Inclusive<br />Community</small></span>
          </div>
        </section>
        <section className="signin" aria-labelledby="signin-heading">
          <h2 id="signin-heading">Sign in</h2>
          <p>Use the account issued by your administrator.</p>
          <form
            method="post"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const fields = new FormData(e.currentTarget);
              setBusy(true);
              setMessage("");
              try {
                const email = String(fields.get("email")).trim();
                const password = String(fields.get("password"));
                const { error } = registering
                  ? await db.auth.signUp({ email, password })
                  : await db.auth.signInWithPassword({ email, password });
                if (error)
                  setMessage(
                    error.status === 429
                      ? "Too many attempts. Wait a few minutes and try again."
                      : registering ? error.message : "Unable to sign in. Check your email and password.",
                  );
                else if (registering) setMessage("Account created. Check your email to confirm it, then sign in.");
              } catch {
                setMessage("Check your internet connection and try again.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <label htmlFor="signin-email">Email address</label>
            <div className="entry-field">
              <Mail aria-hidden />
              <input
                id="signin-email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="name@example.com"
                required
              />
            </div>
            <label htmlFor="signin-password">Password</label>
            <div className="entry-field">
              <LockKeyhole aria-hidden />
              <input
                id="signin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {message && <p role="alert">{message}</p>}
            <button className="entry-submit" disabled={busy || !ready}>
              {busy ? (registering ? "Creating…" : "Signing in…") : registering ? "Create public account" : "Sign in"}
              {busy ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}
            </button>
          </form>
          <button type="button" className="entry-toggle" onClick={() => { setRegistering(!registering); setMessage(""); }}>
            {registering ? "Already have an account? Sign in" : "New to SDO ConnectCalapan? Create a public account"}
          </button>
          <details className="account-help">
            <summary>Need help signing in?</summary>
            <p>
              For a new account or a password reset, contact your SDO administrator. You can also
              ask at the front desk.
            </p>
          </details>
          <Link className="directory-link" to="/directory">
            <MapPinned />
            <span>
              Office directory<small>Browse without signing in</small>
            </span>
            <ChevronRight />
          </Link>
        </section>
      </div>
    </main>
  );
}

export function AccountControls({ email, role }: { email: string; role: string }) {
  const [message, setMessage] = useState("");
  const [changing, setChanging] = useState(false);
  return (
    <Dialog
      onOpenChange={() => {
        setChanging(false);
        setMessage("");
      }}
    >
      <DialogTrigger asChild>
        <button
          aria-label="Account settings"
          className="flex min-h-11 items-center gap-2 rounded-lg bg-secondary px-3 font-semibold text-sm text-primary hover:bg-muted"
        >
          <UserRound size={18} />
          <span className="hidden sm:inline">{role}</span>
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-auto">
        <DialogTitle>Account settings</DialogTitle>
        <DialogDescription>
          {email} · {role}
        </DialogDescription>
        <button
          aria-expanded={changing}
          className="flex items-center gap-2 py-2 font-semibold text-primary"
          onClick={() => setChanging(!changing)}
        >
          <LockKeyhole size={18} />
          Change password
        </button>
        {changing && (
          <form
            className="grid gap-3 rounded-xl bg-muted p-4"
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
        <button
          className="flex gap-2 items-center py-2 text-destructive font-semibold"
          onClick={() =>
            void db.auth.signOut({ scope: "local" }).then(() => window.location.replace("/"))
          }
        >
          <LogOut size={18} />
          Sign out
        </button>
      </DialogContent>
    </Dialog>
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

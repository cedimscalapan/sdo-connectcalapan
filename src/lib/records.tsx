import { createClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { State, Role, Doc } from "./types";
import type * as Actions from "./actions";
import { useRouterState } from "@tanstack/react-router";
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
  const [creating, setCreating] = useState(false);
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
        <div className="bg-primary p-2 text-center text-primary-foreground print:hidden">
          Signed in ·{" "}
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
        {children}
      </div>
    );
  return (
    <main className="mx-auto max-w-md px-5 pt-24">
      <h1 className="text-2xl font-bold">SDO ConnectCalapan</h1>
      <a className="text-primary underline" href="/directory">
        Browse offices without signing in
      </a>
      <p className="my-4">Sign in to book a visit, track documents or manage office work.</p>
      <form
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const fields = new FormData(e.currentTarget);
          if (creating) {
            setMessage("Creating account…");
            const { error } = await db.auth.signUp({
              email: String(fields.get("email")),
              password: String(fields.get("password")),
            });
            setMessage(
              error
                ? error.message
                : "Check your email to confirm the account, then return here to sign in.",
            );
            if (!error) setCreating(false);
            return;
          }
          setMessage("Signing in…");
          const { error } = await db.auth.signInWithPassword({
            email: String(fields.get("email")),
            password: String(fields.get("password")),
          });
          setMessage(error ? "Sign-in failed. Check your credentials and connection." : "");
        }}
      >
        <label>
          Email
          <input
            className="block w-full border rounded p-3"
            type="email"
            name="email"
            required
            autoComplete="username"
          />
        </label>
        <label>
          Password
          <input
            className="block w-full border rounded p-3"
            type="password"
            name="password"
            required
            autoComplete={creating ? "new-password" : "current-password"}
          />
        </label>
        <button className="rounded bg-primary text-primary-foreground p-3">
          {creating ? "Create account" : "Sign in"}
        </button>
        <button
          type="button"
          className="underline"
          onClick={() => {
            setCreating(!creating);
            setMessage("");
          }}
        >
          {creating ? "Back to sign in" : "First time? Create an account"}
        </button>
        <p role="status">{message}</p>
      </form>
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

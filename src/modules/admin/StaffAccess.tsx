import { useEffect, useState } from "react";
import { request } from "@/lib/records";
import { ROLE_LABEL, useApp } from "@/lib/store";
import type { Role } from "@/lib/types";
type Assignment = { email: string; role: Role; officeId: string | null };
export function StaffAccess() {
  const { s } = useApp();
  const [create, setCreate] = useState(true);
  const [rows, setRows] = useState<Assignment[]>([]);
  const [role, setRole] = useState("staff");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  useEffect(() => {
    request("list")
      .then((data) => setRows(data.result))
      .catch(() => setMessage("Unable to load staff."));
  }, []);
  async function assign(row: Assignment, password?: string) {
    setPending(true);
    try {
      if (password !== undefined) {
        await request("createUser", [{ ...row, password }]);
        setMessage(
          "Account created. Share the initial password privately and ask the user to change it after signing in.",
        );
        setCreate(false);
        const fresh = await request("list").catch(() => null);
        if (fresh) setRows(fresh.result);
        return;
      }
      const { result } = await request("assign", [row]);
      setRows(result);
      setMessage("Access updated. The new permissions apply on the next request.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to save permissions.");
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="users">
      <div className="rounded-2xl bg-card border p-5 shadow-card sm:p-6">
        <h2 className="font-bold text-xl">User accounts</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {create
            ? "Check the email address before granting access."
            : "Choose the new role for an existing account."}
        </p>
        <div className="modes">
          {[true, false].map((mode) => (
            <button
              key={String(mode)}
              disabled={pending}
              aria-pressed={create === mode}
              className={create === mode ? "font-bold underline" : "text-primary"}
              onClick={() => {
                setCreate(mode);
                setMessage("");
              }}
            >
              {mode ? "Create user" : "Change role"}
            </button>
          ))}
        </div>
        <form
          key={String(create)}
          className="grid gap-4"
          method="post"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void assign(
              {
                email: String(f.get("email")).trim(),
                role: role as Role,
                officeId: role === "staff" ? String(f.get("office")) : null,
              },
              create ? String(f.get("password")) : undefined,
            );
          }}
        >
          <label>
            Account email
            <input type="email" className="w-full p-3 border rounded" required name="email" />
          </label>
          {create && (
            <label>
              Initial password (12–72 characters)
              <input
                className="block w-full p-3 border rounded"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={72}
                pattern="(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d]).{12,72}"
                title="Use 12–72 characters with letters, numbers and a symbol."
              />
            </label>
          )}
          <label>
            Role
            <select
              className="w-full p-3 border rounded"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="public">Public · personal services</option>
              <option value="staff">Office Staff · assigned office</option>
              <option value="frontdesk">Front Desk · all visits and bookings</option>
              <option value="records">Records Officer · all documents</option>
            </select>
          </label>
          {role === "staff" && (
            <label>
              Office
              <select className="w-full p-3 border rounded" name="office" required>
                {s.offices.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="submit"
            disabled={pending}
            className="bg-primary text-primary-foreground p-3 rounded"
          >
            {pending ? "Saving…" : create ? "Create user" : "Save permissions"}
          </button>
        </form>
        <p className="mt-3 text-sm" role="status">
          {message}
        </p>
      </div>
      <aside className="rounded-2xl bg-card border p-5 shadow-card sm:p-6">
        <h3 className="text-lg font-bold mb-3">Assigned staff ({rows.length})</h3>
        {!rows.length && (
          <p className="text-sm text-muted-foreground">
            Staff will appear here when you assign a role.
          </p>
        )}
        {rows.map((r) => (
          <div key={r.email} className="border-t py-4 text-sm break-words">
            <strong>{r.email}</strong> · {ROLE_LABEL[r.role]}{" "}
            {s.offices.find((o) => o.id === r.officeId)?.name}{" "}
            <button
              className="block text-destructive underline py-2"
              disabled={pending}
              onClick={() => {
                if (confirm("Remove staff access for " + r.email + "?"))
                  void assign({ ...r, role: "public", officeId: null });
              }}
            >
              Remove access
            </button>
          </div>
        ))}
      </aside>
    </section>
  );
}

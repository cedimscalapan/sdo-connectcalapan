import { useEffect, useState } from "react";
import { request } from "@/lib/records";
import { ROLE_LABEL, useApp } from "@/lib/store";
import type { Role } from "@/lib/types";
type Assignment = { email: string; role: Role; officeId: string | null };
export function StaffAccess() {
  const { s } = useApp();
  const [rows, setRows] = useState<Assignment[]>([]);
  const [role, setRole] = useState("staff");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  useEffect(() => {
    request("list")
      .then((data) => setRows(data.result))
      .catch(() => setMessage("Unable to load staff."));
  }, []);
  async function assign(row: Assignment) {
    setPending(true);
    try {
      const { result } = await request("assign", [row]);
      setRows(result);
      setMessage("Access updated. The new permissions apply on the next request.");
    } catch {
      setMessage("Check that the account has confirmed its email and is not an administrator.");
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="grid gap-4">
      <h2 className="font-bold text-xl">Staff access</h2>
      <p>
        Ask staff to register and confirm their email first. Assigning a role replaces the previous
        one. Removing staff access restores personal services.
      </p>
      <form
        className="grid gap-3 rounded-xl border p-4"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void assign({
            email: String(f.get("email")).trim(),
            role: role as Role,
            officeId: role === "staff" ? String(f.get("office")) : null,
          });
        }}
      >
        <label>
          Account email
          <input type="email" className="w-full p-3 border rounded" required name="email" />
        </label>
        <label>
          Role
          <select
            className="w-full p-3 border rounded"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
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
        <button disabled={pending} className="bg-primary text-primary-foreground p-3 rounded">
          Save permissions
        </button>
      </form>
      <p role="status">{message}</p>
      {rows.map((r) => (
        <div key={r.email} className="border-b pb-3">
          <strong>{r.email}</strong> · {ROLE_LABEL[r.role]}{" "}
          {s.offices.find((o) => o.id === r.officeId)?.name}{" "}
          <button
            className="underline"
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
    </section>
  );
}

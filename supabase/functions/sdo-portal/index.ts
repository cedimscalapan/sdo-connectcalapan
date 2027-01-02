import { createClient } from "npm:@supabase/supabase-js@2.99.2";
import { visible, execute, type Access } from "./policy.ts";
import { surveyGate } from "../../../src/lib/actions.ts";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const storage = db.storage.from("sdo-files");
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization,apikey,content-type,x-client-info",
  "Access-Control-Allow-Methods": "POST,OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (body: unknown, status = 200) => Response.json(body, { headers, status });
const accountCreationMessage = (message: string) => {
  const detail = message.toLowerCase();
  if (detail.includes("already been registered") || detail.includes("already exists"))
    return "That email already has an account. Use Change role to update its access.";
  if (detail.includes("password"))
    return "Use a password between 8 and 72 characters.";
  if (detail.includes("email")) return "Enter a valid email address and try again.";
  return `Account creation failed: ${message}`;
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return reply({}, 405);
  let path = "",
    saving = false;
  try {
    const token = req.headers.get("Authorization")?.replace(/^Bearer /i, "");
    let uid: string | null = null;
    if (token) {
      const { data, error } = await db.auth.getUser(token);
      if (error || !data.user?.email_confirmed_at)
        return reply({ error: "Sign in with a confirmed email." }, 401);
      uid = data.user.id;
    }
    const rpc = async (mode: string, args: unknown = {}) => {
      const { data, error } = await db.rpc("sdo_gateway", { actor_id: uid, mode, args });
      if (error) throw error;
      return data;
    };
    if (Number(req.headers.get("content-length")) > 5300000)
      return reply({ error: "File too large." }, 413);
    const form = req.headers.get("content-type")?.includes("multipart/form-data")
      ? await req.formData()
      : null;
    const raw = form ? String(form.get("request")) : await req.text();
    if (raw.length > 20000) return reply({}, 413);
    const { cmd, args = [] } = JSON.parse(raw);
    const a: Access = await rpc("read");
    const snapshot = () => ({
      state: visible(a, uid),
      role: a.role,
      officeId: a.officeId,
      email: a.email,
      revision: a.revision,
    });
    if (cmd === "read") return reply(snapshot());
    if (!uid) return reply({ error: "Please sign in first." }, 401);

    if (["createUser", "assign", "list"].includes(cmd)) {
      if (a.role !== "admin") return reply({ error: "Administrator access required." }, 403);
      if (cmd === "createUser") {
        const { email, password, role, officeId } = args[0] ?? {};
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        if (
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
          typeof password !== "string" ||
          password.length < 8 ||
          password.length > 72 ||
          !["public", "staff", "records", "frontdesk"].includes(role) ||
          (role === "staff" && !a.state.offices.some((o) => o.id === officeId))
        )
          return reply({ error: "Check the email, password, role and office." }, 400);
        const { error } = await db.auth.admin.createUser({
          email: normalizedEmail,
          password,
          email_confirm: true,
          app_metadata: {
            portal_creator: uid,
            portal_creator_email: a.email,
            portal_role: role,
            portal_office: role === "staff" ? officeId : null,
          },
          user_metadata: {
            portal_role: role,
            portal_office: role === "staff" ? officeId : null,
          },
        });
        if (error)
          return reply({ error: accountCreationMessage(error.message) }, 400);
        return reply({ created: true });
      }
      return reply({ result: await rpc(cmd, args[0]) });
    }
    if (cmd === "download") {
      const doc = visible(a, uid).documents.find((d) => d.id === args[0]);
      if (!doc?.filePath) throw Error();
      const { data, error } = await storage.createSignedUrl(doc.filePath, 60, {
        download: doc.fileName,
      });
      if (error) throw error;
      return reply({ result: data.signedUrl });
    }
    if (cmd === "surveyGate") {
      const { gate, visit } = surveyGate(a.state, args[0]);
      return reply({ result: { gate, visit: visit ? { officeId: visit.officeId } : null } });
    }
    const f = form?.get("file");
    if (f instanceof File) {
      if (cmd !== "submitDocument" || !f.size || f.size > 5242880) throw Error();
      const bytes = new Uint8Array(await f.slice(0, 8).arrayBuffer());
      const formats: [string, RegExp, number[]][] = [
        ["application/pdf", /\.pdf$/i, [37, 80, 68, 70, 45]],
        ["image/png", /\.png$/i, [137, 80, 78, 71, 13, 10, 26, 10]],
        ["image/jpeg", /\.jpe?g$/i, [255, 216, 255]],
      ];
      if (
        !formats.some(
          ([mime, re, magic]) =>
            mime === f.type && re.test(f.name) && magic.every((b, i) => bytes[i] === b),
        )
      )
        return reply({ error: "Choose a valid PDF, PNG or JPEG file." }, 400);
      path = uid + "/" + crypto.randomUUID();
    }
    const out = execute(
      a,
      uid,
      cmd,
      args,
      f instanceof File
        ? { path, name: f.name.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(-120) }
        : undefined,
    );
    if (out.state !== a.state) {
      if (path && f instanceof File) {
        const { error } = await storage.upload(path, f, { contentType: f.type, upsert: false });
        if (error) throw error;
      }
      saving = true;
      const revision = await rpc("save", {
        role: a.role,
        officeId: a.officeId,
        state: out.state,
        revision: a.revision,
        operation: crypto.randomUUID(),
      });
      if (revision === -1) {
        if (path) await storage.remove([path]);
        return reply({ error: "Records changed. Refresh and try again." }, 409);
      }
      a.state = out.state;
      a.revision = revision;
    }
    return reply({ ...snapshot(), result: out.result });
  } catch (err) {
    if (path && !saving) await storage.remove([path]);
    return reply(
      { error: "Request unsuccessful. Check permissions and input, then refresh before retrying." },
      400,
    );
  }
});

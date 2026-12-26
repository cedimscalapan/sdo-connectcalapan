import { describe, it, expect } from "vitest";
import { execute, visible, type Access } from "../../supabase/functions/sdo-portal/policy.ts";
import { OFFICES } from "./seed";
import { nextFreeSlot } from "./actions";
function fixture(): Access {
  return {
    role: "public",
    email: "a@example.invalid",
    officeId: null,
    revision: 0,
    state: {
      seq: 1,
      apptSeq: 1,
      docSeq: 1,
      offices: OFFICES,
      holidays: [],
      people: [],
      appointments: [],
      visits: [],
      documents: [],
      notifications: [],
      audit: [],
      tasks: [],
      partners: [],
      surveys: [],
    },
  };
}
const input = {
  name: "Test",
  phone: "09000000000",
  email: "other@example.invalid",
  subject: "Private",
  fileName: "fake.pdf",
};
describe("portal access", () => {
  it("keeps people separate even when phone and supplied email are identical", () => {
    const a = fixture();
    a.state = execute(a, "one", "submitDocument", [input]).state;
    a.state = execute(a, "two", "submitDocument", [input]).state;
    expect(a.state.people).toHaveLength(2);
    expect(visible(a, "one").documents).toHaveLength(1);
    expect(visible(a, "two").documents[0]?.fileName).toBe("");
    expect(visible(a, null).documents).toEqual([]);
    expect(visible(a, null).people).toEqual([]);
    expect(visible({ ...a, role: "frontdesk" }, "staff").documents).toEqual([]);
    expect(visible(a, "one").people[0]?.email).toBe(a.email);
  });
  it("moves attachment access on routing and rejects cross-office changes", () => {
    const a = fixture();
    a.state = execute(a, "one", "submitDocument", [input], {
      path: "one/path",
      name: "file.pdf",
    }).state;
    const id = a.state.documents[0]!.id;
    const details = {
      type: "Request",
      source: "Counter",
      subject: "Private",
      urgency: "Routine",
      dueDate: "",
      toOfficeId: "personnel",
    };
    expect(() => execute(a, "one", "encodeDocument", [id, details])).toThrow();
    a.state = execute({ ...a, role: "records" }, "clerk", "encodeDocument", [id, details]).state;
    const staff: Access = { ...a, role: "staff", officeId: "personnel" };
    expect(visible(staff, "staff").documents[0]?.filePath).toBe("one/path");
    expect(visible({ ...staff, officeId: "records" }, "other").documents).toEqual([]);
    expect(() =>
      execute({ ...staff, officeId: "records" }, "other", "docAction", [
        id,
        "receive",
        { remarks: "" },
      ]),
    ).toThrow();
    expect(() => execute(staff, "staff", "docAction", [id, "release", { remarks: "" }])).toThrow();
    staff.state = execute(staff, "staff", "docAction", [
      id,
      "receive",
      { remarks: "internal" },
    ]).state;
    staff.state = execute(staff, "staff", "docAction", [
      id,
      "forward",
      { remarks: "internal", toOfficeId: "records" },
    ]).state;
    expect(visible(staff, "staff").documents).toEqual([]);
    expect(JSON.stringify(visible({ ...staff, role: "public" }, "one"))).not.toContain("internal");
  });
  it("blocks double booking without exposing other visitors", () => {
    const a = fixture(),
      o = OFFICES[0]!;
    const slot = nextFreeSlot(a.state, o.id, Date.now() + 86400000)!;
    const booking = {
      ...input,
      officeId: o.id,
      serviceId: o.services[0]!.id,
      ...slot,
      consent: true,
      priority: "none",
    };
    a.state = execute(a, "first", "bookAppointment", [booking]).state;
    expect(visible(a, "second").appointments).toEqual([]);
    expect(visible(a, "second").occupied).toHaveLength(1);
    expect(execute(a, "second", "bookAppointment", [booking]).result).toEqual({
      ok: false,
      reason: "slot",
    });
    expect(() =>
      execute(a, "first", "setAppointmentStatus", [a.state.appointments[0]!.id, "confirmed"]),
    ).toThrow();
    expect(() => execute(a, "first", "updateOffice", [o.id, { head: "X" }])).toThrow();
  });
});

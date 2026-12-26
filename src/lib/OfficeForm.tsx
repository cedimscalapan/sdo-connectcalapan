import { useApp } from "./store";
import type { Office } from "./types";
export function OfficeForm({
  run,
  first = false,
}: {
  run: ReturnType<typeof useApp>["run"];
  first?: boolean;
}) {
  const { s } = useApp();
  return (
    <form
      className="grid gap-3 py-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const read = (key: string) => String(data.get(key)).trim();
        const id = first ? "records" : crypto.randomUUID();

        const index = s.offices.filter((o) => o.floor === Number(read("Floor"))).length;
        const office: Office = {
          id,
          name: read("Office name"),
          room: read("Room"),
          floor: read("Floor") === "2" ? 2 : 1,
          way: read("Directions"),
          head: read("Head"),
          phone: read("Phone"),
          email: read("Email"),
          open: "08:00",
          close: "17:00",
          map: { x: 10 + 135 * (index % 3), y: 10 + 110 * Math.floor(index / 3), w: 120, h: 95 },
          services: [
            {
              id: crypto.randomUUID(),
              name: read("First service"),
              minutes: Number(read("Minutes")),
              requirements: [],
              keywords: [],
            },
          ],
        };
        if (await run("addOffice", office)) form.reset();
      }}
    >
      <p>
        Hours default to 08:00–17:00. Adjust hours and services in Admin. Map positions are
        approximate.
      </p>
      {[
        "Office name",
        "Room",
        "Directions",
        "Head",
        "Phone",
        "Email",
        "First service",
        "Minutes",
      ].map((key) => (
        <label key={key}>
          {key}
          <input
            className="block w-full rounded border p-2"
            name={key}
            required
            pattern=".*\S.*"
            type={key === "Minutes" ? "number" : key === "Email" ? "email" : "text"}
            min={1}
            max={480}
            defaultValue={key === "Minutes" ? "15" : ""}
          />
        </label>
      ))}
      <label>
        Floor{" "}
        <select name="Floor">
          <option>1</option>
          <option>2</option>
        </select>
      </label>
      <button className="rounded bg-primary p-3 text-primary-foreground">Save office</button>
    </form>
  );
}

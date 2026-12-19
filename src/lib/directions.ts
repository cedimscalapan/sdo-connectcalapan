import type { T } from "./i18n";
import type { Office } from "./types";

/** Plain step-by-step directions from the main entrance to an office. */
export function directions(office: Office, accessible: boolean, t: T): string[] {
  const name = office.name;
  if (accessible) {
    const steps = [
      t("Use the ramp at the right side of the main entrance."),
      t("Check in at the Front Desk. Priority seating is beside it."),
    ];
    if (office.floor === 1) {
      steps.push(t("The ground-floor corridor is step-free."), t(office.way));
    } else {
      steps.push(
        t("The 2nd floor has no lift. Stay at the Accessibility Desk beside the Front Desk."),
        t("Staff from {office} will come down to serve you there.", { office: name }),
      );
    }
    return steps;
  }
  const steps = [t("Enter through the main entrance and check in at the Front Desk.")];
  if (office.floor === 2)
    steps.push(t("Turn right and take the stairs beside the ICT Unit to the 2nd floor."));
  steps.push(
    t(office.way),
    t("Look for Room {room}: {office}.", { room: office.room, office: name }),
  );
  return steps;
}

/** Search by need: "Where do I request a service record?" */
export function searchByNeed(offices: Office[], query: string) {
  const words = query
    .toLowerCase()
    .replace(/[^a-z0-9ñ\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
  if (words.length === 0) return [];
  const hits: { office: Office; serviceId: string; serviceName: string; score: number }[] = [];
  for (const office of offices) {
    for (const service of office.services) {
      const hay = `${service.name} ${service.keywords.join(" ")} ${office.name}`.toLowerCase();
      const score = words.filter((w) => hay.includes(w)).length;
      if (score > 0) hits.push({ office, serviceId: service.id, serviceName: service.name, score });
    }
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, 5);
}

const STOP = new Set([
  "where",
  "what",
  "how",
  "the",
  "can",
  "get",
  "for",
  "and",
  "you",
  "request",
  "need",
  "want",
  "saan",
  "ako",
  "ang",
  "nang",
  "mga",
  "paano",
  "ano",
  "kailangan",
  "gusto",
  "kumuha",
  "with",
  "from",
  "have",
  "does",
  "mag",
]);

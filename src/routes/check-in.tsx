import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { CheckInScreen } from "@/modules/booking/CheckInScreen";

export const Route = createFileRoute("/check-in")({
  validateSearch: z.object({ ref: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Check in · SDO-ConnectCalapan" },
      { name: "description", content: "Find your booking and show your code at the entrance." },
      { property: "og:title", content: "Check in · SDO-ConnectCalapan" },
      {
        property: "og:description",
        content: "Find your booking and show your code at the entrance.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { ref } = Route.useSearch();
  return <CheckInScreen presetRef={ref} />;
}

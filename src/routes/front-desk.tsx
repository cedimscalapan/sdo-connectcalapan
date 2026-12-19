import { createFileRoute } from "@tanstack/react-router";

import { FrontDeskScreen } from "@/modules/frontdesk/FrontDeskScreen";

export const Route = createFileRoute("/front-desk")({
  head: () => ({
    meta: [
      { title: "Front Desk · SDO-ConnectCalapan" },
      { name: "description", content: "Check in visitors and manage today's list." },
      { property: "og:title", content: "Front Desk · SDO-ConnectCalapan" },
      { property: "og:description", content: "Check in visitors and manage today's list." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <FrontDeskScreen />;
}

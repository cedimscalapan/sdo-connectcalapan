import { createFileRoute } from "@tanstack/react-router";

import { RecordsScreen } from "@/modules/documents/RecordsScreen";

export const Route = createFileRoute("/records")({
  head: () => ({
    meta: [
      { title: "Records · SDO-ConnectCalapan" },
      { name: "description", content: "Encode, route and release documents." },
      { property: "og:title", content: "Records · SDO-ConnectCalapan" },
      { property: "og:description", content: "Encode, route and release documents." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <RecordsScreen />;
}

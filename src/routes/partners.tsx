import { createFileRoute } from "@tanstack/react-router";

import { PartnersScreen } from "@/modules/partners/PartnersScreen";

export const Route = createFileRoute("/partners")({
  head: () => ({
    meta: [
      { title: "Partners · SDO-ConnectCalapan" },
      {
        name: "description",
        content: "Partners of SDO Calapan, their projects, and how to propose a collaboration.",
      },
      { property: "og:title", content: "Partners · SDO-ConnectCalapan" },
      {
        property: "og:description",
        content: "Partners of SDO Calapan, their projects, and how to propose a collaboration.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PartnersScreen />;
}

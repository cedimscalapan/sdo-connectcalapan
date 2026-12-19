import { createFileRoute } from "@tanstack/react-router";

import { AdminScreen } from "@/modules/admin/AdminScreen";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Dashboard · SDO-ConnectCalapan" },
      {
        name: "description",
        content: "Division dashboard: documents, visitors, satisfaction, partners and reports.",
      },
      { property: "og:title", content: "Dashboard · SDO-ConnectCalapan" },
      {
        property: "og:description",
        content: "Division dashboard: documents, visitors, satisfaction, partners and reports.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <AdminScreen />;
}

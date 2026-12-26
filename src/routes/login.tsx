import { createFileRoute } from "@tanstack/react-router";

import { LoginScreen } from "@/modules/auth/LoginScreen";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Workspaces · SDO-ConnectCalapan" },
      { name: "description", content: "Open your assigned SDO ConnectCalapan workspace." },
      { property: "og:title", content: "Workspaces · SDO-ConnectCalapan" },
      {
        property: "og:description",
        content: "Open your assigned SDO ConnectCalapan workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <LoginScreen />;
}

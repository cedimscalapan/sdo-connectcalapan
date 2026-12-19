import { createFileRoute } from "@tanstack/react-router";

import { LoginScreen } from "@/modules/auth/LoginScreen";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Choose a role · SDO-ConnectCalapan" },
      { name: "description", content: "Demo role picker for the SDO-ConnectCalapan prototype." },
      { property: "og:title", content: "Choose a role · SDO-ConnectCalapan" },
      {
        property: "og:description",
        content: "Demo role picker for the SDO-ConnectCalapan prototype.",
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

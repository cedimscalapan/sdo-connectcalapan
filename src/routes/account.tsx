import { createFileRoute } from "@tanstack/react-router";

import { AccountScreen } from "@/modules/account/AccountScreen";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "My account · SDO-ConnectCalapan" },
      { name: "description", content: "Saved details, history and notifications." },
      { property: "og:title", content: "My account · SDO-ConnectCalapan" },
      { property: "og:description", content: "Saved details, history and notifications." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <AccountScreen />;
}

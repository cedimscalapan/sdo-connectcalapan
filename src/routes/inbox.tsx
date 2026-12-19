import { createFileRoute } from "@tanstack/react-router";

import { InboxScreen } from "@/modules/documents/InboxScreen";

export const Route = createFileRoute("/inbox")({
  head: () => ({
    meta: [
      { title: "My Inbox · SDO-ConnectCalapan" },
      { name: "description", content: "Documents and visitors for your office." },
      { property: "og:title", content: "My Inbox · SDO-ConnectCalapan" },
      { property: "og:description", content: "Documents and visitors for your office." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <InboxScreen />;
}

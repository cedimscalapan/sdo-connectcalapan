import { createFileRoute } from "@tanstack/react-router";

import { PaperFormScreen } from "@/modules/paper/PaperFormScreen";

export const Route = createFileRoute("/paper-form")({
  head: () => ({
    meta: [
      { title: "Paper fallback form · SDO-ConnectCalapan" },
      {
        name: "description",
        content: "A printable form for visitors without a phone or internet.",
      },
      { property: "og:title", content: "Paper fallback form · SDO-ConnectCalapan" },
      {
        property: "og:description",
        content: "A printable form for visitors without a phone or internet.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PaperFormScreen />;
}

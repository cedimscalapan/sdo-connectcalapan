import { createFileRoute } from "@tanstack/react-router";

import { HomeScreen } from "@/modules/home/HomeScreen";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Home · SDO-ConnectCalapan" },
      {
        name: "description",
        content:
          "Book a visit, check in, track a document or find an office at the DepEd Schools Division Office of Calapan City.",
      },
      { property: "og:title", content: "Home · SDO-ConnectCalapan" },
      {
        property: "og:description",
        content:
          "Book a visit, check in, track a document or find an office at the DepEd Schools Division Office of Calapan City.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <HomeScreen />;
}

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { BookScreen } from "@/modules/booking/BookScreen";

export const Route = createFileRoute("/book")({
  validateSearch: z.object({ office: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Book a visit · SDO-ConnectCalapan" },
      {
        name: "description",
        content: "Book a visit to an SDO Calapan office in three short steps.",
      },
      { property: "og:title", content: "Book a visit · SDO-ConnectCalapan" },
      {
        property: "og:description",
        content: "Book a visit to an SDO Calapan office in three short steps.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { office } = Route.useSearch();
  return <BookScreen presetOffice={office} />;
}

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { PublicDocuments } from "@/modules/documents/PublicDocuments";

export const Route = createFileRoute("/documents")({
  validateSearch: z.object({ track: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Documents · SDO-ConnectCalapan" },
      {
        name: "description",
        content: "Track a document by its tracking number or submit a new one to SDO Calapan.",
      },
      { property: "og:title", content: "Documents · SDO-ConnectCalapan" },
      {
        property: "og:description",
        content: "Track a document by its tracking number or submit a new one to SDO Calapan.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { track } = Route.useSearch();
  return <PublicDocuments key={track ?? ""} presetTrack={track} />;
}

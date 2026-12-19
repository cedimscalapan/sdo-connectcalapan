import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { DirectoryScreen } from "@/modules/directory/DirectoryScreen";

export const Route = createFileRoute("/directory")({
  validateSearch: z.object({ office: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Find an office · SDO-ConnectCalapan" },
      {
        name: "description",
        content: "Floor maps, office details and step-by-step directions inside SDO Calapan.",
      },
      { property: "og:title", content: "Find an office · SDO-ConnectCalapan" },
      {
        property: "og:description",
        content: "Floor maps, office details and step-by-step directions inside SDO Calapan.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { office } = Route.useSearch();
  return <DirectoryScreen key={office ?? ""} presetOffice={office} />;
}

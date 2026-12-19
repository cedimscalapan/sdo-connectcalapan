import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SurveyScreen } from "@/modules/survey/SurveyScreen";

export const Route = createFileRoute("/survey")({
  validateSearch: z.object({ token: z.string().optional(), kiosk: z.boolean().optional() }),
  head: () => ({
    meta: [
      { title: "Survey · SDO-ConnectCalapan" },
      { name: "description", content: "Three short questions about your visit to SDO Calapan." },
      { property: "og:title", content: "Survey · SDO-ConnectCalapan" },
      {
        property: "og:description",
        content: "Three short questions about your visit to SDO Calapan.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { token, kiosk } = Route.useSearch();
  return <SurveyScreen key={token ?? ""} presetToken={token} kiosk={kiosk === true} />;
}

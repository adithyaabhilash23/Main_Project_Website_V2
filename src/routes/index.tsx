import { createFileRoute } from "@tanstack/react-router";
import { Experience } from "../components/Experience";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Digital Twin — every space, alive." },
      {
        name: "description",
        content:
          "Scan any building with your phone. Generate a live 3D twin. Ask it anything. A cinematic reveal of the Digital Twin product.",
      },
      { property: "og:title", content: "Digital Twin — every space, alive." },
      {
        property: "og:description",
        content: "A single-scroll cinematic reveal of the Digital Twin product.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <Experience />;
}

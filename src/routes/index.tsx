import { createFileRoute } from "@tanstack/react-router";
import { GridBackground } from "../components/checkpoint/GridBackground";
import { Landing } from "../components/checkpoint/Landing";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Checkpoint" },
      { name: "description", content: "Plan life's high-friction projects with a team of AI specialists, one small decision at a time." },
      { property: "og:title", content: "Checkpoint" },
      { property: "og:description", content: "Plan life's high-friction projects with a team of AI specialists, one small decision at a time." },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <>
      <GridBackground />
      <Landing />
    </>
  );
}

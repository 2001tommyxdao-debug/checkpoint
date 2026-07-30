import { createFileRoute } from "@tanstack/react-router";
import { CheckpointApp } from "../components/checkpoint/App";

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [
      { title: "Checkpoint, your team of specialists" },
      { name: "description", content: "Pick a kit, hire your team, and approve one small decision at a time." },
      { property: "og:title", content: "Checkpoint, your team of specialists" },
      { property: "og:description", content: "Pick a kit, hire your team, and approve one small decision at a time." },
    ],
  }),
  component: CheckpointApp,
});
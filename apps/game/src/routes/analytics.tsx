import { createFileRoute } from "@tanstack/solid-router";

import AnalyticsScreen from "~/screens/analytics";

export const Route = createFileRoute("/analytics")({
  component: AnalyticsScreen,
});

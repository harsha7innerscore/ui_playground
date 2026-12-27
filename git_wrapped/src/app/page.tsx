import { Landing } from "@/components/Landing";
import { defaultYear } from "@/lib/dates";

export default function Home() {
  return <Landing initialYear={defaultYear()} maxYear={new Date().getUTCFullYear()} />;
}

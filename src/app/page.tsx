import { redirect } from "next/navigation";
import { Dashboard } from "@/components/dashboard";
export default function Home() {
  if (process.env.PUBLIC_PLAYGROUND_ONLY === "1") redirect("/demo");
  return <Dashboard />;
}

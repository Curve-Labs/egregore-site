import { SovereignHeader } from "@/components/sovereign/SovereignHeader";

export function SiteHeader({ active }: { active?: "home" }) {
  return <SovereignHeader active={active} />;
}

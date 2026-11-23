import {
  Droplets,
  Factory,
  FlaskConical,
  ShieldCheck,
  Sparkles,
  Trees,
  Waves,
  WavesLadder,
  type LucideIcon,
} from "lucide-react";
import type { ServiceIcon as ServiceIconName } from "@/config/site";

const icons: Record<ServiceIconName, LucideIcon> = {
  pool: WavesLadder,
  wave: Waves,
  fountain: Sparkles,
  chemical: FlaskConical,
  purifier: Droplets,
  plant: Factory,
  waterproof: ShieldCheck,
  landscape: Trees,
};

export function ServiceIcon({ name, className }: { name: ServiceIconName; className?: string }) {
  const Icon = icons[name];
  return <Icon className={className} aria-hidden="true" />;
}

import { Camera, Heart, Settings, Sparkles } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: typeof Camera;
}

export const PRIMARY_NAV: NavItem[] = [
  { href: "/try-on", label: "Fitting room", icon: Camera },
  { href: "/stylist", label: "Ask ThreadIQ", icon: Sparkles },
  { href: "/looks", label: "Saved looks", icon: Heart },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: "/settings", label: "Settings", icon: Settings },
];

export const BOTTOM_NAV: NavItem[] = [
  { href: "/try-on", label: "Studio", icon: Camera },
  { href: "/stylist", label: "Stylist", icon: Sparkles },
  { href: "/looks", label: "Looks", icon: Heart },
  { href: "/settings", label: "Settings", icon: Settings },
];

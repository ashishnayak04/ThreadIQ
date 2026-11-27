import {
  Camera,
  Heart,
  Settings,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: typeof Camera;
}

export const PRIMARY_NAV: NavItem[] = [
  { href: "/try-on", label: "Try-on Studio", icon: Camera },
  { href: "/looks", label: "Saved looks", icon: Heart },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: "/settings", label: "Settings", icon: Settings },
];

export const BOTTOM_NAV: NavItem[] = [
  { href: "/try-on", label: "Studio", icon: Camera },
  { href: "/looks", label: "Looks", icon: Heart },
  { href: "/settings", label: "Settings", icon: Settings },
];

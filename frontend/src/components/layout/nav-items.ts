import {
  Clock3,
  Heart,
  LayoutGrid,
  MessagesSquare,
  Settings,
  Sparkles,
  UserRound,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutGrid;
}

export const PRIMARY_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { href: "/stylist", label: "AI Stylist", icon: Sparkles },
  { href: "/history", label: "History", icon: Clock3 },
  { href: "/looks", label: "Saved looks", icon: Heart },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: "/profile", label: "Style profile", icon: UserRound },
  { href: "/settings", label: "Settings", icon: Settings },
];

export const BOTTOM_NAV: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: LayoutGrid },
  { href: "/stylist", label: "Stylist", icon: MessagesSquare },
  { href: "/looks", label: "Looks", icon: Heart },
  { href: "/history", label: "History", icon: Clock3 },
];

import { useIsMutating } from "@tanstack/react-query";
import {
  Building2,
  Check,
  DollarSign,
  LayoutDashboard,
  LoaderCircle,
  Users,
  type LucideProps,
} from "lucide-react";
import { Link, NavLink } from "react-router";

import { ThemeToggle } from "./ThemeToggle";

/** The pipeline icon from the chosen mockup: three columns of falling height. */
function PipelineIcon({ size = 24, strokeWidth = 2, ...rest }: LucideProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...rest}
    >
      <rect x="3" y="3" width="5" height="18" rx="1.5" />
      <rect x="10" y="3" width="5" height="12" rx="1.5" />
      <rect x="17" y="3" width="4" height="7" rx="1.5" />
    </svg>
  );
}

const LINKS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/organizations", label: "Organizations", icon: Building2 },
  { to: "/contacts", label: "Contacts", icon: Users },
  { to: "/deals", label: "Deals", icon: DollarSign },
  { to: "/pipeline", label: "Pipeline", icon: PipelineIcon },
];

export function TopBar() {
  const saving = useIsMutating() > 0;
  return (
    <header className="topbar">
      <div className="topbar-in">
        <Link to="/" className="brand" aria-label="Accountable, dashboard">
          <span className="mark" aria-hidden>
            A
          </span>
          <span className="word">Accountable</span>
        </Link>
        <nav className="nav" aria-label="Main">
          {LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => (isActive ? "active" : undefined)}
            >
              <Icon size={17} strokeWidth={2} aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="saved-note" aria-live="polite">
          <span className="tick" aria-hidden>
            {saving ? <LoaderCircle size={13} /> : <Check size={13} strokeWidth={3} />}
          </span>
          {saving ? "Saving…" : "All changes saved"}
        </div>
        <ThemeToggle />
      </div>
    </header>
  );
}

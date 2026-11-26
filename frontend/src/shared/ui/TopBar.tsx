import { useIsMutating } from "@tanstack/react-query";
import { Building2, Check, CircleDollarSign, Columns3, LayoutGrid, LoaderCircle, Users } from "lucide-react";
import { Link, NavLink } from "react-router";

const LINKS = [
  { to: "/", label: "Dashboard", icon: LayoutGrid, end: true },
  { to: "/organizations", label: "Organizations", icon: Building2 },
  { to: "/contacts", label: "Contacts", icon: Users },
  { to: "/deals", label: "Deals", icon: CircleDollarSign },
  { to: "/pipeline", label: "Pipeline", icon: Columns3 },
];

export function TopBar() {
  const saving = useIsMutating() > 0;
  return (
    <header className="topbar">
      <div className="topbar-in">
        <Link to="/" className="brand" aria-label="Accountable, dashboard">
          <span className="mark" aria-hidden>A</span>
          <span className="word">Accountable</span>
        </Link>
        <nav className="nav" aria-label="Main">
          {LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? "active" : undefined)}>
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
      </div>
    </header>
  );
}

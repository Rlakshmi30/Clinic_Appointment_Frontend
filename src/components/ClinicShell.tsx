import { CalendarDays, CalendarRange, ChartNoAxesColumnIncreasing, ChevronDown, ChevronLeft, ClipboardList, FileText, Heart, LayoutDashboard, LockKeyhole, LogOut, Plus, Search, Stethoscope, UserRound } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useRef } from "react";
import type { ReactNode } from "react";
import { useAuth } from "../hooks/useAuth";
import { initials } from "../utils/name";

export function ClinicBrand() {
  return <Link className="clinic-brand" to="/"><span><Heart size={19} /></span>ClinicCare</Link>;
}

const links = {
  patient: [
    { to: "/my-appointments", label: "My appointments", mobile: "Visits", icon: CalendarDays },
    { to: "/doctors", label: "Find doctors", mobile: "Doctors", icon: Search },
    { to: "/prescriptions", label: "Prescriptions", mobile: "Prescriptions", icon: FileText },
  ],
  doctor: [
    { to: "/dashboard", label: "Appointments", mobile: "Visits", icon: CalendarDays },
    { to: "/working-hours", label: "Availability", mobile: "Availability", icon: CalendarRange },
    { to: "/doctors", label: "Find doctors", mobile: "Doctors", icon: Search },
  ],
  admin: [
    { to: "/admin/doctors", label: "Doctors", mobile: "Doctors", icon: Stethoscope },
    { to: "/admin/appointments", label: "Appointments", mobile: "Visits", icon: CalendarDays },
    { to: "/admin/reports", label: "Reports", mobile: "Reports", icon: ChartNoAxesColumnIncreasing },
  ],
};

export default function ClinicShell({ children }: { children: ReactNode }) {
  const accountRef = useRef<HTMLDetailsElement>(null);
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const auth = pathname === "/login" || pathname === "/register";
  const staff = user && user.role !== "patient" && !user.mustChangePassword;
  const items = user ? links[user.role] : [];
  const name = user?.name || user?.email || "";
  const account = user && (
    <details className="clinic-account" key={pathname} ref={accountRef}>
      <summary aria-label="Account menu">
        <span className="clinic-avatar">{initials(name)}</span>
        <span className="clinic-account-name">{staff ? name : name.split(/\s+/)[0]}</span>
        <ChevronDown size={14} />
      </summary>
      <div className="clinic-account-panel">
        <strong>{name}</strong><small>{user.email}</small><small className="capitalize">{user.role}</small>
        <NavLink to="/dashboard"><LayoutDashboard size={16} /> Dashboard</NavLink>
        <NavLink to="/change-password"><LockKeyhole size={16} /> Change password</NavLink>
        <button type="button" onClick={logout}><LogOut size={16} /> Log out</button>
      </div>
    </details>
  );

  return (
    <div className={`clinic-shell ${staff && !auth ? "clinic-shell--staff" : ""} ${auth ? "clinic-shell--auth" : ""}`}>
      <a className="clinic-skip" href="#clinic-content">Skip to content</a>
      {!auth && (
        <header className="clinic-chrome">
          <div className="clinic-chrome-inner">
            <div className="clinic-identity"><ClinicBrand />{staff && <span className="clinic-role">{user.role}</span>}</div>
            {user?.mustChangePassword ? (
              <div className="clinic-guest">
                <button className="clinic-secondary" type="button" onClick={logout}><LogOut size={16} /> Log out</button>
              </div>
            ) : user ? (
              <>
                <nav className="clinic-nav" aria-label="Main navigation">
                  {items.map(({ to, label, mobile, icon: Icon }) => (
                    <NavLink key={to} to={to} className={pathname === "/appointments" && to === "/doctors" ? "clinic-nav-current" : undefined}>
                      <Icon size={17} /><span className="clinic-nav-label">{label}</span><span className="clinic-nav-mobile">{mobile}</span>
                    </NavLink>
                  ))}
                  <button type="button" className="clinic-mobile-account" onClick={() => {
                    const menu = accountRef.current;
                    if (menu) {
                      menu.open = !menu.open;
                      if (menu.open) menu.querySelector<HTMLElement>("a")?.focus();
                    }
                  }}><UserRound size={17} /><span>Account</span></button>
                </nav>
                <div className="clinic-chrome-actions" id="clinic-account">
                  {!staff && <Link className="clinic-primary clinic-book" to="/appointments"><Plus size={17} /><span>Book<span className="clinic-book-long"> appointment</span></span></Link>}
                  {account}
                </div>
              </>
            ) : (
              <nav className="clinic-guest" aria-label="Main navigation">
                <NavLink to="/doctors"><Search size={17} /> Doctors</NavLink>
                <Link className="clinic-primary" to="/login">Log in</Link>
              </nav>
            )}
          </div>
        </header>
      )}
      <div className="clinic-content" id="clinic-content" tabIndex={-1}>{children}</div>
    </div>
  );
}

export function AuthLayout({ register, children }: { register?: boolean; children: ReactNode }) {
  return (
    <main className={`clinic-auth ${register ? "clinic-auth--register" : ""}`}>
      <aside className="clinic-auth-intro">
        <div className="clinic-auth-brand">
          {register && <Link className="clinic-auth-back" to="/login" aria-label="Back to login"><ChevronLeft size={20} /></Link>}
          <ClinicBrand />
        </div>
        <div>
          <h2>{register ? <>One account for <em>all your visits</em></> : <>Book your clinic visit <em>in minutes</em></>}</h2>
          {register ? <p>Book with a doctor, keep your prescriptions in one place, and read your consultation notes.</p> : (
            <ul>
              <li><CalendarDays size={19} /> See free slots and book an appointment</li>
              <li><ClipboardList size={19} /> Attach prescriptions for your doctor</li>
              <li><CalendarRange size={19} /> Manage upcoming visits</li>
            </ul>
          )}
        </div>
        <small>All times shown in IST</small>
      </aside>
      <div className="clinic-auth-body">{children}</div>
    </main>
  );
}

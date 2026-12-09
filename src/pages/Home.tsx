import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function Home() {
  const { user } = useAuth();

  return (
    <main className="clinic-home">
      <section>
        <h1>Your health, our priority</h1>
        <p>Find doctors and manage your clinic appointments in one place.</p>
        <div>
          <Link className="clinic-primary" to={user ? "/dashboard" : "/login"}>{user ? "Go to dashboard" : "Log in"}</Link>
          <Link className="clinic-secondary" to="/doctors">Find a doctor</Link>
        </div>
      </section>
    </main>
  );
}

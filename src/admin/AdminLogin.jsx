import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { Blossom } from "@/components/ui/decor";
import { useAuth } from "./AuthContext";
import { errorMessage } from "./api";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function AdminLogin() {
  usePageTitle("Admin sign in");
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) navigate("/admin", { replace: true });
  }, [user, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email.trim().toLowerCase(), password);
      navigate("/admin", { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
    {/* a full page load, since the site is a separate app from the admin */}
    <a href="/" className="back-link"><ArrowLeft aria-hidden="true" />Back to the site</a>
    <form onSubmit={submit} className="admin-panel admin-narrow">
      <Blossom detailed className="phc-blossom panel-blossom text-pink" />
      <h1 className="h logo-type">Admin</h1>
      <p className="sub">Sign in to manage reviews.</p>
      <label className="alabel">
        Email
        <input className="in" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="alabel">
        Password
        <input className="in" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      <button type="submit" className="btn btn-wide" disabled={submitting}>
        {submitting ? "Signing in…" : "Sign in"}
      </button>
    </form>
    </>
  );
}

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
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
    <form onSubmit={submit} className="v3-admin-panel v3-admin-narrow" data-testid="admin-login-page">
      <Blossom detailed className="phc-blossom v3-panel-blossom text-mango-yellow" />
      <h1 className="v3-h logo-type">Admin</h1>
      <p className="v3-sub">Sign in to manage reviews.</p>
      <label className="v3-alabel">
        Email
        <input className="v3-in" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} data-testid="admin-email-input" />
      </label>
      <label className="v3-alabel">
        Password
        <input className="v3-in" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} data-testid="admin-password-input" />
      </label>
      <button type="submit" className="v3-btn v3-btn-wide" disabled={submitting} data-testid="admin-login-submit">
        {submitting ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

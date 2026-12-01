import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AdminLayout } from "./AdminLayout";
import { AuthProvider } from "./AuthContext";
import { ProtectedRoute } from "./ProtectedRoute";
import Admin from "./Admin";
import AdminLogin from "./AdminLogin";
import YearInGamingEditor from "./YearInGamingEditor";
import HomeEditor from "./HomeEditor";

const Toaster = lazy(() =>
  import("sonner").then((m) => ({ default: m.Toaster }))
);

function LeaveAdmin() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    window.location.replace(`${pathname}${search}${hash}`);
  }, [pathname, search, hash]);
  return null;
}

export default function AdminApp() {
  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route element={<AdminLayout />}>
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
              <Route path="/admin/year-in-gaming" element={<ProtectedRoute><YearInGamingEditor /></ProtectedRoute>} />
              <Route path="/admin/home" element={<ProtectedRoute><HomeEditor /></ProtectedRoute>} />
            </Route>
            <Route path="*" element={<LeaveAdmin />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>

      <Suspense fallback={null}>
        <Toaster
          theme="light"
          position="bottom-right"
          toastOptions={{
            style: {
              background: "var(--forest)",
              color: "var(--white)",
              border: "1px solid var(--forest)",
              borderRadius: "4px",
              fontFamily: "var(--font-sans)",
              fontSize: "14px",
              boxShadow: "0 10px 28px -12px color-mix(in srgb, var(--forest) 35%, transparent)",
            },
          }}
        />
      </Suspense>
    </div>
  );
}

import { BrowserRouter, Routes, Route } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
// every page ships with the site: each is only a few KB, and loading them separately left the sheet blank first
import Home from "@/pages/Home";
import TierList from "@/pages/TierList";
import About from "@/pages/About";
import Reviews from "@/pages/Reviews";
import ReviewDetail from "@/pages/ReviewDetail";
import Guidelines from "@/pages/Guidelines";
import Awards from "@/pages/Awards";
import YearInGaming from "@/pages/YearInGaming";
import Contact from "@/pages/Contact";
import Credits from "@/pages/Credits";
import NotFound from "@/pages/NotFound";

const Toaster = lazy(() =>
  import("sonner").then((m) => ({ default: m.Toaster }))
);

// the admin is a separate app; the back button can still hand its address to this one, so the page loads it properly
function OpenAdmin() {
  useEffect(() => window.location.reload(), []);
  return null;
}

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/admin/*" element={<OpenAdmin />} />
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/reviews" element={<Reviews />} />
              <Route path="/reviews/:slug" element={<ReviewDetail />} />
              <Route path="/tier-list" element={<TierList />} />
              <Route path="/awards" element={<Awards />} />
              <Route path="/year-in-gaming" element={<YearInGaming />} />
              <Route path="/year-in-gaming/:year" element={<YearInGaming />} />
              <Route path="/guidelines" element={<Guidelines />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/credits" element={<Credits />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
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

export default App;

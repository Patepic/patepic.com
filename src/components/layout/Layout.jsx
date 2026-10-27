import { Outlet, useLocation } from "react-router-dom";
import { Suspense, useEffect, useRef } from "react";
import { Banner, PageBody, Footer, BackToTopChip } from "../v3/shell";
import { RouteSkeleton } from "../ui/skeleton";
import { PageErrorBoundary } from "../PageErrorBoundary";
import { useScrollReveal } from "../../hooks/useScrollReveal";

export const Layout = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const mainRef = useRef(null);
  useScrollReveal(mainRef);
  const home = pathname === "/";

  return (
    <div className="relative min-h-screen flex flex-col">
      <Banner key={pathname} home={home} />
      <main ref={mainRef} className="flex-1 relative">
        <PageBody>
          <PageErrorBoundary key={pathname}>
            <Suspense fallback={<RouteSkeleton pathname={pathname} />}>
              <div key={pathname} className={home ? undefined : "page-enter"}>
                <Outlet />
              </div>
            </Suspense>
          </PageErrorBoundary>
        </PageBody>
      </main>
      <Footer />
      <BackToTopChip />
    </div>
  );
};

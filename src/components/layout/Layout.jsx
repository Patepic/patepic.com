import { Outlet, useLocation } from "react-router-dom";
import { Suspense, useEffect } from "react";
import { Banner, PageBody, Footer, BackToTopChip } from "../v3/shell";
import { RouteSkeleton } from "../ui/skeleton";
import { PageErrorBoundary } from "../PageErrorBoundary";

export const Layout = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="relative min-h-screen flex flex-col">
      <Banner key={pathname} home={pathname === "/"} />
      <main className="flex-1 relative">
        <PageBody>
          <PageErrorBoundary key={pathname}>
            <Suspense fallback={<RouteSkeleton />}>
              <div key={pathname}>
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

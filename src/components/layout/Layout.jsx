import { Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Banner, EdgeBlossoms, PageBody, Footer, BackToTopChip } from "../shell";
import { PageErrorBoundary } from "../PageErrorBoundary";

export const Layout = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="relative min-h-screen flex flex-col">
      <Banner key={pathname} />
      <EdgeBlossoms />
      <main className="flex-1 relative">
        {/* Home lays out its own full-width bands; the other pages sit on the sheet */}
        <PageBody bare={pathname === "/"}>
          <PageErrorBoundary key={pathname}>
            <div key={pathname}>
              <Outlet />
            </div>
          </PageErrorBoundary>
        </PageBody>
      </main>
      <Footer />
      <BackToTopChip />
    </div>
  );
};

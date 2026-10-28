/** Shown while a page's code loads: a paper title and a few paper blocks, no spinner. */
export const RouteSkeleton = () => (
  <div data-testid="route-skeleton" aria-label="Loading">
    <div className="v3-skel mx-auto h-12 w-64" />
    <div className="v3-skel mx-auto mt-6 h-24 max-w-[560px]" />
    <div className="v3-skel mt-10 h-72" />
  </div>
);

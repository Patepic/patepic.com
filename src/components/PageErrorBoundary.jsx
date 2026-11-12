import { Component } from "react";

export class PageErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="text-center py-10">
        <h1 className="h logo-type">Something went wrong</h1>
        <div className="box intro text-left">
          This page didn't load properly. Try reloading it.
        </div>
        <div className="btnrow">
          <button type="button" className="btn" onClick={() => window.location.reload()}>Reload</button>
        </div>
      </div>
    );
  }
}

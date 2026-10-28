import { Component } from "react";

export class PageErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="v3-pageroot text-center py-10">
        <h1 className="v3-h logo-type">Something went wrong</h1>
        <div className="v3-box has-flag v3-intro text-left">
          <span className="v3-flag">Hmm</span>
          This page didn't load properly. Try reloading it.
        </div>
        <div className="v3-btnrow">
          <button type="button" className="v3-btn" onClick={() => window.location.reload()}>Reload</button>
        </div>
      </div>
    );
  }
}

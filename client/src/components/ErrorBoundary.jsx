import { Component } from "react";

// Catches errors while drawing a page and shows a message instead of a blank white screen.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("The app crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="center-screen">
        <div className="notice">
          <h1>Something went wrong on this page</h1>
          <p>{this.state.error.message}</p>
          <p>Press F12 and open the Console tab for details, then reload the page.</p>
          <button className="btn btn-quiet" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      </div>
    );
  }
}
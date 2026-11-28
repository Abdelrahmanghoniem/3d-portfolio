import { Component } from "react";

// If a 3D scene fails (no GPU, lost context), drop it quietly: the page still works without it.
export default class CanvasBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.warn("3D scene disabled:", error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

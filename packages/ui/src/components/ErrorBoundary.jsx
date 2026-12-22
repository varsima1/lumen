import { Component } from 'react';
import { QueryErrorResetBoundary } from '@tanstack/react-query';

class Boundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate({ resetKey }) {
    if (this.state.failed && resetKey !== this.props.resetKey) this.setState({ failed: false });
  }
  render() {
    const { children, fallback, onReset } = this.props;
    const retry = () => {
      onReset();
      this.setState({ failed: false });
    };
    return this.state.failed ? fallback(retry) : children;
  }
}

/** Contains rendering and loading failures. Navigating away or retrying clears the error. */
export function ErrorBoundary({ resetKey, fallback, children }) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <Boundary resetKey={resetKey} onReset={reset} fallback={fallback}>
          {children}
        </Boundary>
      )}
    </QueryErrorResetBoundary>
  );
}

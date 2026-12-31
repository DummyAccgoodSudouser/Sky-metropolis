import React from 'react';

export default class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { error: string }> {
  state = { error: '' };
  static getDerivedStateFromError(e: Error) { return { error: e.message }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ padding: 24, minHeight: '100vh', background: '#0f172a', color: '#fff' }}>
        <h1>Something went wrong</h1>
        <p>{this.state.error}</p>
        <button onClick={() => window.location.reload()}>Reload the game</button>
      </div>
    );
  }
}

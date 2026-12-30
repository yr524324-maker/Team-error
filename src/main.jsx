import AuthGate from './components/AuthGate.jsx';
import './fx.js';
import { MotionConfig } from 'framer-motion';
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#0a0a0f', color: '#fff', padding: 24, textAlign: 'center', fontFamily: 'sans-serif' }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800 }}>TEAMERROR</h1>
            <p style={{ color: '#a1a1aa', margin: '12px 0 20px' }}>Something went wrong loading the guild. Tap reload.</p>
            <button onClick={() => window.location.reload()} style={{ background: 'linear-gradient(90deg,#22d3ee,#8b5cf6)', color: '#fff', border: 0, borderRadius: 12, padding: '12px 28px', fontWeight: 700, cursor: 'pointer' }}>Reload</button>
            <p style={{ color: '#52525b', fontSize: 12, marginTop: 16 }}>{String(this.state.error?.message || this.state.error)}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <MotionConfig reducedMotion={window.matchMedia?.('(pointer: coarse)').matches ? 'always' : 'user'}><AuthGate><App /></AuthGate></MotionConfig>
    </ErrorBoundary>
  </React.StrictMode>,
);

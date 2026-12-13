import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/globals.css';

async function bootstrap() {
  if (!window.d4Api) {
    const { ensureCrossPlatformApi } = await import('./platform/androidBridge');
    await ensureCrossPlatformApi();
  }
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

void bootstrap();

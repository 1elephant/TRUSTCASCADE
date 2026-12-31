import React, { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet
} from 'react-router-dom';

import { resetEcosystem } from './api';

import Landing from './pages/landing';
import CommandCentre from './pages/commandcentre';
import EcosystemExplorer from './pages/ecosystemexplorer';
import ThreatIntelligence from './pages/threatintelligence';
import ResponseStrategy from './pages/responsestrategy';

import Sidebar from './components/sidebar';

// Prevent duplicate reset requests during React development remounts.
let sessionResetPromise = null;

function initializeEcosystemSession() {
  const sessionKey = 'trustcascade_session_initialized';

  if (sessionStorage.getItem(sessionKey) === 'true') {
    return Promise.resolve();
  }

  if (!sessionResetPromise) {
    sessionResetPromise = resetEcosystem()
      .then(() => {
        sessionStorage.setItem(sessionKey, 'true');
      })
      .catch(error => {
        sessionStorage.removeItem(sessionKey);
        throw error;
      })
      .finally(() => {
        sessionResetPromise = null;
      });
  }

  return sessionResetPromise;
}

function SessionInitializer({ children }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    initializeEcosystemSession()
      .then(() => {
        if (active) setReady(true);
      })
      .catch(err => {
        if (active) setError(err.message);
      });

    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div style={{ padding: '30px' }}>
        <h3>Unable to initialise ecosystem</h3>
        <p>{error}</p>
        <button
          onClick={() => {
            setError('');
            initializeEcosystemSession()
              .then(() => setReady(true))
              .catch(err => setError(err.message));
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (!ready) {
    return <div>Initialising TRUSTCASCADE ecosystem...</div>;
  }

  return children;
}

function DashboardLayout() {
  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <SessionInitializer>
        <Routes>
          <Route path="/" element={<Landing />} />

          <Route element={<DashboardLayout />}>
            <Route
              path="/command-centre"
              element={<CommandCentre />}
            />

            <Route
              path="/ecosystem"
              element={<EcosystemExplorer />}
            />

            <Route
              path="/threats"
              element={<ThreatIntelligence />}
            />

            <Route
              path="/response"
              element={<ResponseStrategy />}
            />
          </Route>

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </SessionInitializer>
    </BrowserRouter>
  );
}

export default App;



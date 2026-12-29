
import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet
} from 'react-router-dom';

import Landing from './pages/landing';
import CommandCentre from './pages/commandcentre';
import EcosystemExplorer from './pages/ecosystemexplorer';
import ThreatIntelligence from './pages/threatintelligence';
import ResponseStrategy from './pages/responsestrategy';

import Sidebar from './components/sidebar';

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
    </BrowserRouter>
  );
}

export default App;



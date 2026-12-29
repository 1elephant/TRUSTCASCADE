
import React, { useEffect, useState } from 'react';
import Topbar from '../components/topbar';
import MetricCard from '../components/metriccard';
import EventCard from '../components/eventcard';

import {
  fetchSystems,
  fetchEvents,
  fetchSimulationStatus,
  startSimulation,
  stopSimulation
} from '../api';

function CommandCentre() {
  const [systems, setSystems] = useState([]);
  const [events, setEvents] = useState([]);
  const [running, setRunning] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [loading, setLoading] = useState(true);

  async function loadData() {
    try {
      const [systemData, eventData, statusData] =
        await Promise.all([
          fetchSystems(),
          fetchEvents(),
          fetchSimulationStatus()
        ]);

      setSystems(systemData);
      setEvents(eventData);
      setRunning(statusData.running);

    } catch (error) {
      console.error('Dashboard loading failed:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();

    const interval = setInterval(loadData, 3000);

    return () => clearInterval(interval);
  }, []);

  async function toggleSimulation() {
    if (toggling) return;

    setToggling(true);

    try {
      if (running) {
        await stopSimulation();
      } else {
        await startSimulation();
      }

      // Confirm the actual backend state
      const status = await fetchSimulationStatus();
      setRunning(status.running);

      // Refresh dashboard data
      await loadData();

    } catch (error) {
      console.error('Simulation control failed:', error);
    } finally {
      setToggling(false);
    }
  }

  const suspiciousEvents = events.filter(
    event => event.trust_result?.trust_status === 'SUSPICIOUS'
  ).length;

  const needsReviewEvents = events.filter(
    event => event.trust_result?.trust_status === 'NEEDS_REVIEW'
  ).length;

  const exposedSystems = systems.filter(
    system => system.status === 'EXPOSED'
  ).length;

  const activeSystems = systems.filter(
    system => system.status !== 'ISOLATED'
  ).length;

  return (
    <div className="page-container">
      <Topbar
        title="Command Centre"
        subtitle="Ecosystem overview and operational intelligence"
      />

      <section className="welcome-section">
        <div>
          <p className="section-eyebrow">ECOSYSTEM OVERVIEW</p>
          <h2 className="display-font">
            Intelligence at a glance.
          </h2>
          <p>Monitor trust, exposure and ecosystem resilience.</p>
        </div>

        <button
          className={`simulation-button ${running ? 'running' : ''}`}
          onClick={toggleSimulation}
          disabled={toggling}
        >
          {toggling
            ? 'PLEASE WAIT...'
            : running
              ? 'STOP SIMULATION'
              : 'START SIMULATION'}
        </button>
      </section>

      <section className="metrics-grid">
        <MetricCard
          title="TOTAL SYSTEMS"
          value={loading ? '--' : systems.length}
          subtitle="Across all departments"
          icon="◈"
        />

        <MetricCard
          title="ACTIVE SYSTEMS"
          value={loading ? '--' : activeSystems}
          subtitle="Currently operational"
          icon="⌘"
          status="LIVE"
        />

        <MetricCard
          title="SUSPICIOUS EVENTS"
          value={loading ? '--' : suspiciousEvents}
          subtitle="Detected in event feed"
          icon="⚠"
        />

        <MetricCard
          title="NEEDS REVIEW"
          value={loading ? '--' : needsReviewEvents}
          subtitle="Awaiting trust verification"
          icon="◉"
        />

        <MetricCard
          title="EXPOSED SYSTEMS"
          value={loading ? '--' : exposedSystems}
          subtitle="Marked as exposed"
          icon="⌁"
        />
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <p className="section-eyebrow">LIVE INTELLIGENCE</p>
            <h3 className="display-font">Recent Events</h3>
          </div>

          <span className="event-count">
            {events.length} EVENTS
          </span>
        </div>

        <div className="event-list">
          {events.length > 0 ? (
            events.slice(0, 8).map(event => (
              <EventCard
                key={event.event_id}
                event={event}
              />
            ))
          ) : (
            <p className="empty-state">
              No events available. Start the simulation to generate activity.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

export default CommandCentre;


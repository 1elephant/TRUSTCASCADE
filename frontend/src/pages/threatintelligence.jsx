
import React, { useEffect, useState } from 'react';
import Topbar from '../components/topbar';
import EventCard from '../components/eventcard';
import { fetchEvents } from '../api';

function ThreatIntelligence() {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    async function loadEvents() {
      try {
        const data = await fetchEvents();
        setEvents(data);
      } catch (error) {
        console.error('Threat intelligence loading failed:', error);
      }
    }

    loadEvents();
    const interval = setInterval(loadEvents, 3000);

    return () => clearInterval(interval);
  }, []);

    const suspicious = events.filter(
    event => event.trust_result?.trust_status === 'SUSPICIOUS'
    );

    const needsReview = events.filter(
    event => event.trust_result?.trust_status === 'NEEDS_REVIEW'
    );

  return (
    <div className="page-container">
      <Topbar
        title="Threat Intelligence"
        subtitle="Trust verification and cascading threat observations"
      />

      <section className="welcome-section">
        <div>
          <p className="section-eyebrow">THREAT ANALYSIS</p>
          <h2 className="display-font">Every signal matters.</h2>
          <p>
            Review incoming events and identify data that
            requires investigation.
          </p>
        </div>
      </section>

      <section className="metrics-grid">
        <div className="metric-card">
          <p className="metric-title">TOTAL EVENTS</p>
          <h2 className="metric-value">{events.length}</h2>
        </div>

        <div className="metric-card">
          <p className="metric-title">SUSPICIOUS</p>
          <h2 className="metric-value">{suspicious.length}</h2>
        </div>

        <div className="metric-card">
          <p className="metric-title">NEEDS REVIEW</p>
          <h2 className="metric-value">{needsReview.length}</h2>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <p className="section-eyebrow">EVENT MONITOR</p>
            <h3 className="display-font">Latest Activity</h3>
          </div>

          <span className="event-count">
            LIVE FEED
          </span>
        </div>

        <div className="event-list">
          {events.length > 0 ? (
            events.slice(0, 30).map(event => (
              <EventCard key={event.event_id} event={event} />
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

export default ThreatIntelligence;

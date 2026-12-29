
import React from 'react';

function EventCard({ event }) {
  const trust = event.trust_result || {};
  const status = trust.trust_status || 'PROCESSING';
  const suspicious = status === 'SUSPICIOUS';

  return (
    <div className="event-card">
      <div className={`event-indicator ${suspicious ? 'danger' : 'normal'}`} />

      <div className="event-content">
        <div className="event-heading">
          <strong>{event.event_type || 'System Event'}</strong>
          <span>
            {event.timestamp
              ? new Date(event.timestamp).toLocaleTimeString()
              : 'Recent'}
          </span>
        </div>

        <p>
          {event.source_system} → {event.destination_system}
        </p>

        <span className={`event-status ${suspicious ? 'danger' : 'normal'}`}>
          {status}
        </span>
      </div>
    </div>
  );
}

export default EventCard;



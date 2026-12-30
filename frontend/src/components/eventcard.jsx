
import React from 'react';

function EventCard({ event, selected, onClick }) {
  const trust = event.trust_result || {};
  const status = trust.trust_status || 'PROCESSING';
  const suspicious = status === 'SUSPICIOUS';

  return (
    <div
      className="event-card"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      style={{
        cursor: 'pointer',
        border: selected
          ? '1px solid #C49A62'
          : '1px solid transparent',
        background: selected
          ? 'rgba(167, 122, 67, 0.12)'
          : undefined
      }}
    >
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




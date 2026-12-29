
import React from 'react';

function MetricCard({ title, value, subtitle, icon, status }) {
  return (
    <div className="metric-card">
      <div className="metric-card-top">
        <span className="metric-icon">{icon}</span>
        {status && <span className="metric-status">{status}</span>}
      </div>

      <p className="metric-title">{title}</p>

      <h2 className="metric-value">{value ?? '--'}</h2>

      {subtitle && (
        <p className="metric-subtitle">{subtitle}</p>
      )}
    </div>
  );
}

export default MetricCard;

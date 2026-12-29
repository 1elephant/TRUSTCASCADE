
import React from 'react';

function Topbar({ title, subtitle }) {
  return (
    <header className="topbar">
      <div>
        <h1 className="display-font">{title}</h1>
        <p>{subtitle}</p>
      </div>

      <div className="topbar-right">
        <span className="system-indicator">
          <span className="status-dot" />
          ECOSYSTEM ONLINE
        </span>

        <div className="analyst-label">
          ANALYST
        </div>
      </div>
    </header>
  );
}

export default Topbar;

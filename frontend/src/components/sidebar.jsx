
import React from 'react';
import { NavLink } from 'react-router-dom';

const navigation = [
  { name: 'Command Centre', path: '/command-centre', icon: '◈' },
  { name: 'Ecosystem Explorer', path: '/ecosystem', icon: '⌘' },
  { name: 'Threat Intelligence', path: '/threats', icon: '⌁' },
  { name: 'Response Strategy', path: '/response', icon: '⟁' },
];

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <h2 className="display-font">TRUST<span>CASCADE</span></h2>
        <p>ECOSYSTEM INTELLIGENCE</p>
      </div>

      <div className="sidebar-section-label">
        COMMAND
      </div>

      <nav className="sidebar-nav">
        {navigation.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''}`
            }
          >
            <span className="sidebar-icon">{item.icon}</span>
            {item.name}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-status-dot" />
        ECOSYSTEM MONITORING
        <p>TRUSTCASCADE v1.0</p>
      </div>
    </aside>
  );
}

export default Sidebar;

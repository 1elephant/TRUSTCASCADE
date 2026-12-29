
import React from 'react';
import { useNavigate } from 'react-router-dom';

function Landing() {
  const navigate = useNavigate();

  return (
    <main className="landing-page">
      <div className="landing-content">
        <p className="landing-eyebrow">
          DIGITAL ECOSYSTEM INTELLIGENCE
        </p>

        <h1 className="display-font">
          TRUST<span>CASCADE</span>
        </h1>

        <p className="landing-tagline">
          When Trust Breaks, Cascades Begin.
        </p>

        <p className="landing-description">
          Explore the hidden connections of a digital ecosystem.
          Detect compromised trust, trace cascading threats,
          and discover intelligent resilience strategies.
        </p>

        <button
          className="enter-button"
          onClick={() => navigate('/command-centre')}
        >
          ENTER ECOSYSTEM →
        </button>
      </div>

      <div className="landing-footer">
        TRUST • INTELLIGENCE • RESILIENCE
      </div>
    </main>
  );
}

export default Landing;


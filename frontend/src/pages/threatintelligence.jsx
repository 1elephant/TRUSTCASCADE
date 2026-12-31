import React, { useEffect, useState, useRef } from 'react';
import Topbar from '../components/topbar';
import EventCard from '../components/eventcard';
import { fetchEvents } from '../api';

function ThreatIntelligence() {
  const analysisRef = useRef(null);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function loadEvents() {
      try {
        const data = await fetchEvents();

        if (isMounted) {
          setEvents(data);
        }
      } catch (error) {
        console.error('Threat intelligence loading failed:', error);
      }
    }

    loadEvents();
    const interval = setInterval(loadEvents, 3000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);
  useEffect(() => {
    if (selectedEventId && analysisRef.current) {
      analysisRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  }, [selectedEventId]);

  const suspicious = events.filter(
    event => event.trust_result?.trust_status === 'SUSPICIOUS'
  );

  const needsReview = events.filter(
    event => event.trust_result?.trust_status === 'NEEDS_REVIEW'
  );

  const selectedEvent = events.find(
    event => event.event_id === selectedEventId
  );

  const trust = selectedEvent?.trust_result || {};
  const cascade = selectedEvent?.cascade_result || {};
  const impact = selectedEvent?.impact_result || [];

  const verificationItems = [
    {
      label: 'Integrity Engine',
      value: trust.integrity,
      question: 'Has the data changed from its trusted reference?'
    },
    {
      label: 'Provenance Engine',
      value: trust.provenance,
      question: 'Can we establish where this data came from?'
    },
    {
      label: 'Version Engine',
      value: trust.version,
      question: 'Is this the expected and acceptable version?'
    }
  ];

  const statusColor = value => {
    if (value === 'VALID' || value === 'PASSED') return '#65B889';
    if (value === 'MISMATCH' || value === 'INVALID') return '#E47777';
    return '#D6A65D';
  };

  const detailStyle = {
    background: 'rgba(255,255,255,0.035)',
    border: '1px solid rgba(255,255,255,0.09)',
    borderRadius: '10px',
    padding: '16px',
    minWidth: 0
  };

  const labelStyle = {
    color: '#A99B89',
    fontSize: '11px',
    letterSpacing: '1px',
    marginBottom: '6px'
  };

  const valueStyle = {
    color: '#F0E8DC',
    fontSize: '14px',
    fontWeight: 600,
    overflowWrap: 'anywhere'
  };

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
            <br />
            <p className="section-eyebrow">Select and Explore the latest events and their details.</p>
          </div>
          <span className="event-count">LIVE FEED</span>
        </div>

        <div className="event-list">
          {events.length > 0 ? (
            events.slice(0, 30).map(event => (
              <EventCard
                key={event.event_id}
                event={event}
                selected={selectedEventId === event.event_id}
                onClick={() => setSelectedEventId(event.event_id)}
              />
            ))
          ) : (
            <p className="empty-state">
              No events available. Start the simulation to generate activity.
            </p>
          )}
        </div>
      </section>

        {selectedEvent && (
          <section
            ref={analysisRef}
            className="dashboard-section"
            style={{
              marginTop: '28px',
              scrollMarginTop: '30px'
            }}
          >
          <div className="section-heading">
            <div>
              <p className="section-eyebrow">EVENT INVESTIGATION</p>
              <h3 className="display-font">
                Investigation Details
              </h3>
            </div>

            <button
              onClick={() => setSelectedEventId(null)}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#D8C8B4',
                padding: '8px 14px',
                borderRadius: '7px',
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>

          {/* EVENT OVERVIEW */}

          <div style={{ ...detailStyle, marginBottom: '16px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px'
              }}
            >
              <div>
                <p style={labelStyle}>EVENT ID</p>
                <strong style={valueStyle}>
                  {selectedEvent.event_id}
                </strong>
              </div>

              <span
                className="event-status danger"
                style={{ padding: '6px 12px' }}
              >
                {trust.trust_status || 'PROCESSING'}
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
                gap: '18px',
                marginTop: '22px'
              }}
            >
              {[
                ['Event Type', selectedEvent.event_type],
                ['Actor', selectedEvent.actor_id],
                ['Actor Type', selectedEvent.actor_type],
                ['Source System', selectedEvent.source_system],
                ['Data Origin', selectedEvent.data_origin_system],
                ['Destination', selectedEvent.destination_system],
                ['Action', selectedEvent.action_type],
                ['Data ID', selectedEvent.data_id],
                ['Data Type', selectedEvent.data_type],
                ['Data Version', selectedEvent.data_version],
                [
                  'Timestamp',
                  selectedEvent.timestamp
                    ? new Date(selectedEvent.timestamp).toLocaleString()
                    : 'Unavailable'
                ]
              ].map(([label, value]) => (
                <div key={label}>
                  <p style={labelStyle}>{label.toUpperCase()}</p>
                  <p style={valueStyle}>{value ?? 'Unavailable'}</p>
                </div>
              ))}
            </div>
          </div>

          {/* TRUST VERIFICATION */}

          <div style={{ ...detailStyle, marginBottom: '16px' }}>
            <p className="section-eyebrow">TRUST VERIFICATION</p>
            <h3 className="display-font">Why was this event flagged?</h3>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '12px',
                marginTop: '18px'
              }}
            >
              {verificationItems.map(item => (
                <div
                  key={item.label}
                  style={{
                    padding: '16px',
                    borderRadius: '8px',
                    background: 'rgba(255,255,255,0.035)',
                    border: '1px solid rgba(255,255,255,0.08)'
                  }}
                >
                  <p style={labelStyle}>{item.label.toUpperCase()}</p>

                  <strong
                    style={{
                      color: statusColor(item.value),
                      fontSize: '15px'
                    }}
                  >
                    {item.value || 'Unavailable'}
                  </strong>
                  <p style={{ color: '#D6A65D', fontSize: '12px', lineHeight: 1.5 , marginTop: '6px' }}>
                    {item.question}
                  </p>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '18px' }}>
              <p style={labelStyle}>VERIFICATION EXPLANATION</p>
              <p style={{ color: '#E5D8C7', lineHeight: 1.6 }}>
                {trust.message || 'No verification explanation available.'}
              </p>
            </div>
          </div>

          {/* PROPAGATION */}

          <div style={{ ...detailStyle, marginBottom: '16px' }}>
            <p className="section-eyebrow">CASCADE ANALYSIS</p>
            <h3 className="display-font">Data Propagation</h3>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: '12px',
                marginTop: '18px'
              }}
            >
              {[
                ['Entry System', cascade.entry_system],
                ['Exposed Systems', cascade.total_exposed],
                ['Field Relevant', cascade.total_field_relevant],
                ['Actually Consumed', cascade.total_actually_consumed]
              ].map(([label, value]) => (
                <div key={label}>
                  <p style={labelStyle}>{label.toUpperCase()}</p>
                  <strong style={valueStyle}>
                    {value ?? 'Unavailable'}
                  </strong>
                </div>
              ))}
            </div>

            <h4 style={{ color: '#E5D8C7', marginTop: '24px' }}>
              Propagation Paths
            </h4>

            {cascade.propagation_paths?.length > 0 ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '9px',
                  marginTop: '12px'
                }}
              >
                {cascade.propagation_paths.map((path, index) => (
                  <div
                    key={`${path.source}-${path.destination}-${index}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '12px',
                      padding: '11px',
                      borderRadius: '7px',
                      background: 'rgba(167,122,67,0.09)',
                      border: '1px solid rgba(167,122,67,0.2)'
                    }}
                  >
                    <strong>{path.source}</strong>
                    <span style={{ color: '#C49A62' }}>→</span>
                    <strong>{path.destination}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className="empty-state">
                No propagation paths available for this event.
              </p>
            )}

            <h4 style={{ color: '#E5D8C7', marginTop: '24px' }}>
              Actually Consumed Systems
            </h4>

            <p style={{ color: '#C8B9A7', lineHeight: 1.6 }}>
              {cascade.actually_consumed_systems?.length
                ? cascade.actually_consumed_systems.join(', ')
                : 'No consumption records available.'}
            </p>

            <h4 style={{ color: '#E5D8C7', marginTop: '24px' }}>
              Consumption Analysis
            </h4>

            <div
              style={{
                marginTop: '12px',
                padding: '16px',
                borderRadius: '9px',
                background: 'rgba(255,255,255,0.035)',
                border: '1px solid rgba(255,255,255,0.08)'
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                  gap: '16px'
                }}
              >
                <div>
                  <p style={labelStyle}>FIELD-RELEVANT SYSTEMS</p>
                  <h3 style={{ color: '#D6A65D' }}>
                    {cascade.total_field_relevant ?? 'N/A'}
                  </h3>
                </div>

                <div>
                  <p style={labelStyle}>ACTUALLY CONSUMED</p>
                  <h3 style={{ color: '#65B889' }}>
                    {cascade.total_actually_consumed ?? 'N/A'}
                  </h3>
                </div>
              </div>

              <p style={{ color: '#C8B9A7', lineHeight: 1.7, marginTop: '16px' }}>
                <strong style={{ color: '#E5D8C7' }}>Field Relevance :</strong>
                Identifies systems whose data requirements overlap with the
                data manipulated in the event.
              </p>

              <p style={{ color: '#C8B9A7', lineHeight: 1.7 }}>
                <strong style={{ color: '#E5D8C7' }}>Exposure:</strong>
                Identifies systems reachable through dependency propagation
                paths from the entry system.
              </p>

              <p style={{ color: '#C8B9A7', lineHeight: 1.7 }}>
                <strong style={{ color: '#E5D8C7' }}>Actual Consumption :</strong>
                Identifies systems recorded as having consumed the particular
                data through previous consumption records.
              </p>

              <p style={{ color: '#D6A65D', lineHeight: 1.7, marginTop: '12px' }}>
                These three measurements distinguish data relevance,
                potential cascade reach, and recorded event consumption.
              </p>
            </div>
          </div>

          {/* IMPACT ANALYSIS */}

          <div style={detailStyle}>
            <p className="section-eyebrow">SYSTEM IMPACT</p>
            <h3 className="display-font">Impact Analysis</h3>

            {impact.length > 0 ? (
              <div style={{ overflowX: 'auto', marginTop: '16px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left', padding: '11px' }}>
                        System
                      </th>
                      <th style={{ textAlign: 'left', padding: '11px' }}>
                        Impact Score
                      </th>
                      <th style={{ textAlign: 'left', padding: '11px' }}>
                        Impact Level
                      </th>
                      <th style={{ textAlign: 'left', padding: '11px' }}>
                        SCC Score
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {impact.map(item => (
                      <tr key={item.system_id}>
                        <td style={{ padding: '11px' }}>
                          {item.system_id}
                        </td>
                        <td style={{ padding: '11px' }}>
                          {item.impact_score}
                        </td>
                        <td
                          style={{
                            padding: '11px',
                            color: item.impact_level === 'HIGH'
                              ? '#E47777'
                              : item.impact_level === 'MEDIUM'
                                ? '#D6A65D'
                                : '#65B889'
                          }}
                        >
                          {item.impact_level}
                        </td>
                        <td style={{ padding: '11px' }}>
                          {item.scc_score}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="empty-state">
                No impact analysis available for this event.
              </p>
            )}

          </div>
          <div
            style={{
              marginTop: '24px',
              padding: '18px',
              borderRadius: '10px',
              background: 'rgba(255,255,255,0.035)',
              border: '1px solid rgba(255,255,255,0.08)'
            }}
          >
            <p className="section-eyebrow">SCORING METHODOLOGY</p>

            <h4 style={{ color: '#E5D8C7', marginBottom: '10px' }}>
              Understanding Impact Scores
            </h4>

            <p style={{ color: '#C8B9A7', lineHeight: 1.7 }}>
              The Impact Score represents the overall potential consequence
              of a system being affected by untrustworthy data. It combines
              seven weighted factors: operational importance, data sensitivity,
              dependency criticality, financial impact, recovery cost,
              risk tolerance and structural interdependence.
            </p>
            <div
              style={{
                marginTop: '20px',
                borderRadius: '8px',
                background: 'rgba(0,0,0,0.18)',
                border: '1px solid rgba(255,255,255,0.08)',
                overflowX: 'auto'
              }}
            >
              <p style={{ color: '#D6A65D', fontWeight: '600' }}>
                Impact Score Formula
              </p>

              <p style={{ color: '#E5D8C7', lineHeight: 1.9 }}>
                Impact Score = 10 × [
                0.17(OI) + 0.17(DS) + 0.17(DC) +
                0.1275(FI) + 0.1275(RC) +
                0.085(10 − RT) + 0.15(SCC / 10)
                ]
              </p>

              <p style={{ color: '#C8B9A7', fontSize: '13px', lineHeight: 1.7 }}>
                OI: Operational Importance | DS: Data Sensitivity |
                DC: Dependency Criticality | FI: Financial Impact |
                RC: Recovery Cost | RT: Risk Tolerance |
                SCC: Strongly Connected Component Score
              </p>
            </div>

            <p style={{ color: '#D6A65D', fontSize: '13px' }}>
              Scale: 0–100. Higher scores indicate greater potential impact.
            </p>

            <div
              style={{
                borderTop: '1px solid rgba(255,255,255,0.1)',
                margin: '18px 0'
              }}
            />

            <h4 style={{ color: '#E5D8C7', marginBottom: '10px' }}>
              Understanding SCC Scores
            </h4>

            <p style={{ color: '#C8B9A7', lineHeight: 1.7 }}>
              The Strongly Connected Component (SCC) Score measures
              structural interdependence within the ecosystem. Systems
              belonging to larger strongly connected groups receive
              higher scores.
            </p>

            <p style={{ color: '#D6A65D', fontSize: '15px', margin: '14px 0' }}>
              SCC = ((Component Size − 1) / (Total Systems − 1)) × 100
            </p>

            <p style={{ color: '#C8B9A7', fontSize: '13px', lineHeight: 1.7 }}>
              Component Size represents the number of systems in the
              strongly connected group. A score of 0 indicates that
              the system belongs to a singleton component.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

export default ThreatIntelligence;


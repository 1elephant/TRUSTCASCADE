
import React, { useEffect, useState } from 'react';
import {
    ReactFlow,
    Background,
    Controls,
    MiniMap,
    Handle,
    Position
} from '@xyflow/react';

import '@xyflow/react/dist/style.css';

import Topbar from '../components/topbar';
import { fetchSystems, fetchDependencies } from '../api';

function SystemNode({ data }) {
  const status = (data.status || 'ACTIVE').toLowerCase();

  return (
    <div className={`ecosystem-circle-node ${status}`}>
      <Handle type="target" position={Position.Top} />

      <span>{data.system_id}</span>

      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}
const nodeTypes = {
  systemNode: SystemNode
};

function EcosystemExplorer() {
    const [systems, setSystems] = useState([]);
    const [dependencies, setDependencies] = useState([]);
    const [selectedSystem, setSelectedSystem] = useState(null);
    const [nodes, setNodes] = useState([]);
    const [edges, setEdges] = useState([]);
    const [loading, setLoading] = useState(true);
    const [reactFlowInstance, setReactFlowInstance] = useState(null);
    useEffect(() => {
        if (reactFlowInstance && nodes.length > 0) {
            reactFlowInstance.fitView({ padding: 0.2 });
        }
    }, [nodes, reactFlowInstance]);

 
    useEffect(() => {
    let isMounted = true;

    async function loadEcosystem() {
        try {
        const [systemData, dependencyData] = await Promise.all([
            fetchSystems(),
            fetchDependencies()
        ]);

        if (!isMounted) return;

        setSystems(systemData);
        setDependencies(dependencyData);

        const departments = [...new Set(
            systemData.map(system => system.department)
        )];

        const departmentRows = {};

        const graphNodes = systemData.map(system => {
            const departmentIndex = departments.indexOf(system.department);
            const row = departmentRows[system.department] || 0;

            departmentRows[system.department] = row + 1;

            return {
            id: system.system_id,
            type: 'systemNode',
            position: {
                x: departmentIndex * 250,
                y: row * 145
            },
            data: {
                system_id: system.system_id,
                name: system.name,
                status: system.status || 'ACTIVE'
            }
            };
        });

        const graphEdges = dependencyData.map((dependency, index) => ({
            id: `edge-${index}`,
            source: dependency.source_system,
            target: dependency.destination_system,
            type: 'smoothstep',
            animated: true,
            style: {
            stroke: '#A77A43',
            strokeWidth: 1.5
            }
        }));

        setNodes(graphNodes);
        setEdges(graphEdges);

        setSelectedSystem(previous =>
            previous
            ? systemData.find(
                system => system.system_id === previous.system_id
                ) || null
            : null
        );

        } catch (error) {
        console.error('Ecosystem refresh failed:', error);
        } finally {
        if (isMounted) setLoading(false);
        }
    }

    loadEcosystem();

    const interval = setInterval(loadEcosystem, 3000);

    return () => {
        isMounted = false;
        clearInterval(interval);
    };
    }, []);


  function handleNodeClick(event, node) {
    const system = systems.find(
      item => item.system_id === node.id
    );

    setSelectedSystem(system || null);
  }

  return (
    <div className="page-container">
      <Topbar
        title="Ecosystem Explorer"
        subtitle="Interactive system dependency and data-flow intelligence"
      />

      <section className="welcome-section">
        <div>
          <p className="section-eyebrow">DIGITAL ECOSYSTEM</p>
          <h2 className="display-font">The network of trust.</h2>
          <p>
            Explore system connections and trace dependencies
            across the digital ecosystem.
          </p>
        </div>
      </section>

      <section className="graph-legend">
        <span><i className="legend-dot active-dot" /> Active</span>
        <span><i className="legend-dot exposed-dot" /> Exposed</span>
        <span><i className="legend-dot suspicious-dot" /> Suspicious</span>
        <span><i className="legend-dot isolated-dot" /> Isolated</span>
      </section>

      <section className="graph-container">
        {loading ? (
          <p className="empty-state">Loading ecosystem graph...</p>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodeClick={handleNodeClick}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.2}
            maxZoom={1.8}
            onInit={setReactFlowInstance}
          >
            <Background color="#574532" gap={25} />
            <Controls />
            <MiniMap
              nodeColor={node => {
                const status = (node.data.status || 'ACTIVE').toLowerCase();

                if (status === 'exposed') return '#82A9B5';
                if (status === 'suspicious') return '#C66B52';
                if (status === 'isolated') return '#81735F';

                return '#79A879';
              }}
              maskColor="rgba(17,16,14,0.75)"
            />
          </ReactFlow>
        )}
      </section>

      <section className="graph-information">
        <span>{systems.length} SYSTEMS</span>
        <span>{dependencies.length} DEPENDENCIES</span>
        <span>SELECT A NODE TO INSPECT</span>
      </section>

      {selectedSystem && (
        <section className="dashboard-section system-details">
          <div className="section-heading">
            <div>
              <p className="section-eyebrow">SYSTEM INSPECTION</p>
              <h3 className="display-font">
                {selectedSystem.name}
              </h3>
            </div>

            <button
              className="close-details"
              onClick={() => setSelectedSystem(null)}
            >
              CLOSE ×
            </button>
          </div>

          <div className="system-detail-grid">
            <div>
              <span>SYSTEM ID</span>
              <strong>{selectedSystem.system_id}</strong>
            </div>

            <div>
              <span>DEPARTMENT</span>
              <strong>{selectedSystem.department}</strong>
            </div>

            <div>
              <span>STATUS</span>
              <strong>{selectedSystem.status || 'ACTIVE'}</strong>
            </div>
          </div>

          <p className="system-description">
            {selectedSystem.description}
          </p>

          <h4 className="result-heading">Consumed Data Fields</h4>

          <div className="field-list">
            {(selectedSystem.consumed_fields || []).map(field => (
              <span key={field}>{field}</span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default EcosystemExplorer;


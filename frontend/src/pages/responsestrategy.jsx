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
import {
  fetchSystems,
  fetchDependencies,
  generateResponse,
  updateSystemParameters
} from '../api';

const defaultWeights = {
  operational_importance: 0.20,
  dependency_criticality: 0.20,
  financial_impact: 0.20,
  recovery_cost: 0.20,
  risk_tolerance: 0.20
};

function AllocationNode({ data }) {
  const status = (data.status || 'ACTIVE').toLowerCase();

  return (
    <div
      className={`allocation-node ${status} ${
        data.selected ? 'selected' : ''
      }`}
    >
      <Handle type="target" position={Position.Top} />
      <span>{data.system_id}</span>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

const allocationNodeTypes = {
  allocationNode: AllocationNode
};

function ResponseStrategy() {
  const [systems, setSystems] = useState([]);
  const [dependencies, setDependencies] = useState([]);
  const [selectedSystem, setSelectedSystem] = useState('');
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);

  const [weights, setWeights] = useState(defaultWeights);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [parameterValues, setParameterValues] = useState({});
  const [savingParameters, setSavingParameters] = useState(false);
  const [parameterError, setParameterError] = useState('');

  useEffect(() => {
    async function loadEcosystem() {
      try {
        const [systemData, dependencyData] = await Promise.all([
          fetchSystems(),
          fetchDependencies()
        ]);

        setSystems(systemData);
        setDependencies(dependencyData);

        const departments = [
          ...new Set(systemData.map(system => system.department))
        ];

        const departmentRows = {};

        const graphNodes = systemData.map(system => {
          const departmentIndex = departments.indexOf(system.department);
          const row = departmentRows[system.department] || 0;

          departmentRows[system.department] = row + 1;

          return {
            id: system.system_id,
            type: 'allocationNode',
            position: {
              x: departmentIndex * 280,
              y: row * 130
            },
            data: {
              system_id: system.system_id,
              status: system.status || 'ACTIVE',
              selected: false
            }
          };
        });

        const graphEdges = dependencyData.map((dependency, index) => ({
          id: `allocation-edge-${index}`,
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

        if (systemData.length > 0) {
          setSelectedSystem(systemData[0].system_id);
        }
      } catch (err) {
        setError('Could not load ecosystem.');
      }
    }

    loadEcosystem();
  }, []);
  useEffect(() => {
    const system = systems.find(
      item => item.system_id === selectedSystem
    );

    if (system) {
      setParameterValues({ ...system.parameters });
      setParameterError('');
    }
  }, [selectedSystem, systems]);
  function handleParameterChange(key, value) {
    setParameterValues(previous => ({
      ...previous,
      [key]: Number(value)
    }));
  }

  async function saveParameters() {
    setSavingParameters(true);
    setParameterError('');

    try {
      const updates = {
        operational_importance: parameterValues.operational_importance,
        data_sensitivity: parameterValues.data_sensitivity,
        dependency_criticality: parameterValues.dependency_criticality,
        financial_impact: parameterValues.financial_impact,
        recovery_cost: parameterValues.recovery_cost,
        risk_tolerance: parameterValues.risk_tolerance,
        current_workload: parameterValues.current_workload,
        resource_allocated: parameterValues.resource_allocated
      };

      await updateSystemParameters(selectedSystem, updates);

      setSystems(previous =>
        previous.map(system =>
          system.system_id === selectedSystem
            ? {
                ...system,
                parameters: {
                  ...system.parameters,
                  ...updates
                }
              }
            : system
        )
      );
    } catch (err) {
      setParameterError(
        err.message || 'Could not save parameters.'
      );
    } finally {
      setSavingParameters(false);
    }
  }

  function handleNodeClick(event, node) {
    setSelectedSystem(node.id);
    setResult(null);

    setNodes(previous =>
      previous.map(item => ({
        ...item,
        data: {
          ...item.data,
          selected: item.id === node.id
        }
      }))
    );
  }
  function updateWeight(key, value) {
    setWeights(previous => ({
      ...previous,
      [key]: Number(value)
    }));
  }

  async function createPlan() {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const total = Object.values(weights).reduce(
        (sum, value) => sum + value,
        0
      );

      if (Math.abs(total - 1) > 0.0001) {
        throw new Error('Allocation weights must add up to 1.00.');
      }

      const response = await generateResponse(selectedSystem, weights);
      setResult(response);
    } catch (err) {
      setError(err.message || 'Could not generate response plan.');
    } finally {
      setLoading(false);
    }
  }
  const allocationPlan =
    result?.workload_result?.redistribution_plan || [];

  const allocationNodes = result
    ? [
        {
          id: selectedSystem,
          type: 'allocationNode',
          position: { x: 50, y: 150 },
          data: {
            system_id: selectedSystem,
            status: 'ISOLATED',
            selected: true
          }
        },
        ...allocationPlan.map((item, index) => ({
          id: item.target_system,
          type: 'allocationNode',
          position: {
            x: 380,
            y: index * 130 + 50
          },
          data: {
            system_id: item.target_system,
            status: 'ACTIVE',
            selected: false
          }
        }))
      ]
    : [];

  const allocationEdges = allocationPlan.map((item, index) => {
    const resourceItem = result?.resource_result?.resource_plan?.find(
      resource => resource.target_system === item.target_system
    );

    return {
      id: `allocation-result-${index}`,
      source: selectedSystem,
      target: item.target_system,
      type: 'smoothstep',
      animated: true,
      label: `Workload: ${item.workload_allocated} | Resources: ${
        resourceItem?.resource_allocated ?? 0
      }`,
      style: {
        stroke: '#D5A65C',
        strokeWidth: 2
      },
      labelStyle: {
        fill: '#E7D7B9',
        fontSize: 11
      }
    };
  });

  return (
    <div className="page-container">
      <Topbar
        title="Response Strategy"
        subtitle="Explore cost-aware ecosystem resilience decisions"
      />

      {/* PAGE INTRODUCTION */}
      <section className="welcome-section">
        <div>
          <p className="section-eyebrow">RESILIENCE PLANNING</p>
          <h2 className="display-font">Restore the balance.</h2>
          <p>
            Analyse system dependencies, configure allocation priorities,
            and simulate ecosystem workload redistribution.
          </p>
        </div>
      </section>

      {/* MAIN WORKSPACE */}
      <section className="dashboard-section strategy-workspace">

        {/* LEFT CONFIGURATION SIDEBAR */}
        <aside className="system-config-sidebar">
          <p className="section-eyebrow">SYSTEM CONFIGURATION</p>

          <h3 className="display-font">
            {selectedSystem || 'Select System'}
          </h3>

          <p className="strategy-note">
            Modify the characteristics and resource settings
            of the selected system.
          </p>

          <div className="system-parameter-grid">
            {[
              ['operational_importance', 'Operational Importance', 1, 10],
              ['data_sensitivity', 'Data Sensitivity', 1, 10],
              ['dependency_criticality', 'Dependency Criticality', 1, 10],
              ['financial_impact', 'Financial Impact', 1, 10],
              ['recovery_cost', 'Recovery Cost', 1, 10],
              ['risk_tolerance', 'Risk Tolerance', 1, 10],
              ['current_workload', 'Current Workload', 0, 100],
              ['resource_allocated', 'Allocated Resources', 0, 100]
            ].map(([key, label, min, max]) => (
              <label className="system-parameter-control" key={key}>
                <span>{label.toUpperCase()}</span>

                <input
                  type="number"
                  min={min}
                  max={max}
                  value={parameterValues[key] ?? ''}
                  onChange={event =>
                    handleParameterChange(key, event.target.value)
                  }
                />
              </label>
            ))}
          </div>

          <button
            className="simulation-button"
            onClick={saveParameters}
            disabled={!selectedSystem || savingParameters}
          >
            {savingParameters ? 'SAVING...' : 'SAVE PARAMETERS'}
          </button>

          {parameterError && (
            <p className="error-message">{parameterError}</p>
          )}
        </aside>

        {/* RIGHT ECOSYSTEM GRAPH */}
        <div className="strategy-main">
          <p className="section-eyebrow">01 / DIGITAL ECOSYSTEM</p>

          <h3 className="display-font">Network of Trust</h3>

          <p className="strategy-note">
            Select any system to configure its parameters.
            Explore connections across all three departments.
          </p>

          <div className="allocation-graph-container">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={allocationNodeTypes}
              onNodeClick={handleNodeClick}
              fitView
              fitViewOptions={{ padding: 0.2 }}
              minZoom={0.2}
              maxZoom={1.8}
            >
              <Background color="#574532" gap={25} />
              <Controls />
            </ReactFlow>
          </div>

          <p className="strategy-note">
            SELECTED SYSTEM: <strong>{selectedSystem || 'NONE'}</strong>
          </p>
        </div>
      </section>

      {/* ALLOCATION COST MODEL */}
      <section className="dashboard-section">
        <p className="section-eyebrow">02 / ALLOCATION ENGINE</p>

        <h3 className="display-font">Cost Weight Configuration</h3>

        <div className="equation-panel">
          <p className="section-eyebrow">ALLOCATION COST MODEL</p>

          <p className="equation-text">
            Base Cost =
            (OI × W₁) + (DC × W₂) + (FI × W₃) +
            (RC × W₄) + ((10 − RT) × W₅)
          </p>

          <p className="strategy-note">
            OI: Operational Importance · DC: Dependency Criticality
            · FI: Financial Impact · RC: Recovery Cost
            · RT: Risk Tolerance
          </p>
        </div>

        <p className="strategy-note">
          Adjust the importance of each factor.
          All weights must total 1.00.
        </p>

        <div className="weight-grid">
          {Object.entries(weights).map(([key, value]) => (
            <label className="weight-control" key={key}>
              <span>
                {key.replaceAll('_', ' ').toUpperCase()}
              </span>

              <strong>{value.toFixed(2)}</strong>

              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={value}
                onChange={event =>
                  updateWeight(key, event.target.value)
                }
              />
            </label>
          ))}
        </div>

        <p className="weight-total">
          TOTAL WEIGHT: {
            Object.values(weights)
              .reduce((sum, value) => sum + value, 0)
              .toFixed(2)
          }
        </p>

        <button
          className="simulation-button"
          onClick={createPlan}
          disabled={!selectedSystem || loading}
        >
          {loading ? 'GENERATING PLAN...' : 'GENERATE RESPONSE PLAN'}
        </button>

        {error && <p className="error-message">{error}</p>}
      </section>

      {/* RESPONSE RESULTS */}
      {result && (
        <section className="dashboard-section">
          <p className="section-eyebrow">03 / PROPOSED RESPONSE</p>

          <h3 className="display-font">Redistribution Results</h3>

          {result.workload_result && (
            <>
              <div className="result-summary">
                <div>
                  <span>ISOLATED SYSTEM</span>
                  <strong>
                    {result.workload_result.isolated_system}
                  </strong>
                </div>

                <div>
                  <span>WORKLOAD TO REDISTRIBUTE</span>
                  <strong>
                    {result.workload_result.workload_to_redistribute}
                  </strong>
                </div>

                <div>
                  <span>UNALLOCATED WORKLOAD</span>
                  <strong>
                    {result.workload_result.unallocated_workload}
                  </strong>
                </div>
              </div>

              <h4 className="result-heading">
                Visual Workload Redistribution
              </h4>

              <div className="allocation-graph-container">
                <ReactFlow
                  nodes={allocationNodes}
                  edges={allocationEdges}
                  nodeTypes={allocationNodeTypes}
                  fitView
                  fitViewOptions={{ padding: 0.3 }}
                  minZoom={0.3}
                  maxZoom={1.5}
                  nodesDraggable={false}
                  nodesConnectable={false}
                >
                  <Background color="#574532" gap={25} />
                  <Controls />
                </ReactFlow>
              </div>

              <h4 className="result-heading">Workload Allocation</h4>

              {result.workload_result.redistribution_plan.map(
                (item, index) => (
                  <div className="result-row" key={index}>
                    <strong>{item.target_system}</strong>
                    <span>
                      {item.workload_allocated} workload units
                    </span>
                    <span>Cost: {item.allocation_cost}</span>
                  </div>
                )
              )}
            </>
          )}

          {result.resource_result && (
            <>
              <h4 className="result-heading">Resource Allocation</h4>

              <div className="result-summary">
                <div>
                  <span>ISOLATED SYSTEM</span>
                  <strong>
                    {result.resource_result.isolated_system}
                  </strong>
                </div>

                <div>
                  <span>RESOURCES REDISTRIBUTED</span>
                  <strong>
                    {result.resource_result.resources_to_redistribute}
                  </strong>
                </div>
              </div>

              {result.resource_result.resource_plan.map(
                (item, index) => (
                  <div className="result-row" key={index}>
                    <strong>{item.target_system}</strong>
                    <span>
                      Workload: {item.workload_allocated}
                    </span>
                    <span>
                      Resources: {item.resource_allocated}
                    </span>
                  </div>
                )
              )}
            </>
          )}
        </section>
      )}
    </div>
  );

}

export default ResponseStrategy;

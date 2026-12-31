// const API_BASE_URL = "https://trustcascade.onrender.com";
const API_BASE_URL = "http://127.0.0.1:8000";

export async function fetchSystems() {
  const response = await fetch(`${API_BASE_URL}/systems`);
  if (!response.ok) throw new Error("Failed to fetch systems");
  return response.json();
}

export async function fetchDependencies() {
  const response = await fetch(`${API_BASE_URL}/dependencies`);
  if (!response.ok) throw new Error("Failed to fetch dependencies");
  return response.json();
}

export async function fetchEvents() {
  const response = await fetch(`${API_BASE_URL}/events`);
  if (!response.ok) throw new Error("Failed to fetch events");
  return response.json();
}

export async function startSimulation() {
  const response = await fetch(`${API_BASE_URL}/simulation/start`, {
    method: "POST"
  });
  if (!response.ok) throw new Error("Failed to start simulation");
  return response.json();
}

export async function stopSimulation() {
  const response = await fetch(`${API_BASE_URL}/simulation/stop`, {
    method: "POST"
  });
  if (!response.ok) throw new Error("Failed to stop simulation");
  return response.json();
}

export async function generateResponse(systemId, weights) {
  const response = await fetch(
    `${API_BASE_URL}/ecosystem/respond/${systemId}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(weights)
    }
  );

  if (!response.ok) throw new Error("Failed to generate response plan");
  return response.json();
}

export async function fetchSimulationStatus() {
  const response = await fetch(`${API_BASE_URL}/simulation/status`);

  if (!response.ok) {
    throw new Error("Failed to fetch simulation status");
  }

  return response.json();
}

export async function updateSystemParameters(systemId, parameters) {
  const response = await fetch(
    `${API_BASE_URL}/systems/${systemId}/parameters`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(parameters)
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to update system parameters");
  }

  return response.json();
}
export async function resetEcosystem() {
  const response = await fetch(`${API_BASE_URL}/ecosystem/reset`, {
    method: "POST"
  });

  if (!response.ok) {
    throw new Error("Failed to reset ecosystem");
  }

  return response.json();
}

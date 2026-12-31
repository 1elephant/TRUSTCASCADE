from fastapi.middleware.cors import CORSMiddleware
import asyncio

from fastapi import FastAPI, HTTPException
from engine.impact_engine import calculate_impact, calculate_scc_scores
from engine.workload_engine import redistribute_workload
from engine.resource_engine import allocate_resources
from engine.cascade_engine import trace_cascade
from engine.trust_engine import (
    create_trusted_hashes,
    verify_integrity,
    approve_update
)

from simulation.system_generator import initialize_ecosystem
from simulation.event_generator import (
    initialize_trusted_data,
    generate_event,
    TRUSTED_METADATA,
    TRUSTED_DATA
)
from simulation.config import EVENT_INTERVAL



app = FastAPI(title="TRUSTCASCADE")


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://trustcascade.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



# Simulation state
systems = []
dependencies = []
events = []
ground_truth = []
trusted_hashes = {}
scc_information = {}

simulation_task = None
simulation_running = False


@app.on_event("startup")
async def startup():
    global systems, dependencies, trusted_hashes, scc_information

    systems, dependencies = initialize_ecosystem()

    scc_information = calculate_scc_scores(systems, dependencies)
    print("\n--- SCC DEBUG ---")
    for system_id, info in scc_information.items():
        print(system_id, info)

    trusted_data = initialize_trusted_data()
    trusted_hashes = create_trusted_hashes(trusted_data)

@app.post("/ecosystem/reset")
async def reset_ecosystem():
    global systems, dependencies
    global events, ground_truth
    global trusted_hashes, scc_information
    global simulation_task, simulation_running

    # Stop any running simulation
    simulation_running = False

    if simulation_task:
        simulation_task.cancel()

        try:
            await simulation_task
        except asyncio.CancelledError:
            pass

        simulation_task = None

    # Generate a fresh ecosystem
    systems, dependencies = initialize_ecosystem()

    # Recalculate SCC information for the new graph
    scc_information = calculate_scc_scores(
        systems,
        dependencies
    )

    # Clear previous simulation records
    events.clear()
    ground_truth.clear()

    # Reinitialise trusted data and hashes
    trusted_data = initialize_trusted_data()
    trusted_hashes = create_trusted_hashes(trusted_data)

    return {
        "message": "Ecosystem reset successfully",
        "total_systems": len(systems),
        "total_dependencies": len(dependencies),
        "total_events": len(events)
    }

async def run_simulation():
    global simulation_running

    while simulation_running:

        # Generate a new event
        event = generate_event(dependencies)

        # Find the destination system
        destination = next(
            (
                system for system in systems
                if system["system_id"] == event["destination_system"]
            ),
            None
        )

        # Check whether the destination uses incoming payload fields
        relevant_fields = []

        if destination:
            relevant_fields = [
                field for field in event["payload"]
                if field in destination["consumed_fields"]
            ]

        # Update consumption record
        if relevant_fields:
            event["consumption_record"]["system_id"] = (
                event["destination_system"]
            )
            event["consumption_record"]["status"] = "SIMULATED"
        else:
            event["consumption_record"]["system_id"] = None
            event["consumption_record"]["status"] = "NOT_CONSUMED"

        event["consumption_record"]["relevant_fields"] = relevant_fields

        data_id = event["data_id"]

        # TRUST ENGINE
        trusted_hash = trusted_hashes[data_id]
        trusted_metadata = TRUSTED_METADATA[data_id]

        trust_result = verify_integrity(
            incoming_payload=event["payload"],
            trusted_hash=trusted_hash,
            incoming_origin=event["data_origin_system"],
            incoming_version=event["data_version"],
            trusted_metadata=trusted_metadata
        )

        event["trust_result"] = trust_result

        # CASCADE ENGINE
        event["cascade_result"] = trace_cascade(
            entry_system=event["destination_system"],
            dependencies=dependencies,
            systems=systems,
            payload=event["payload"],
            consumed_by_system=event["consumption_record"]["system_id"]
        )

        # IMPACT ENGINE
        relevant_system_ids = {
            item["system_id"]
            for item in event["cascade_result"]["field_relevant_systems"]
        }

        event["impact_result"] = [
            calculate_impact(
                system,
                is_exposed=(
                    system["system_id"] in relevant_system_ids
                    and trust_result["trust_status"] != "VERIFIED"
                ),
                scc_score=scc_information[system["system_id"]]["scc_score"]
            )
            for system in systems
        ]
        # UPDATE SYSTEM STATUSES BASED ON TRUST RESULTS
        if trust_result["trust_status"] != "VERIFIED":

            for system in systems:

                system_id = system["system_id"]

                if system_id in relevant_system_ids:

                    # Preserve systems that have already been isolated
                    if system["status"] == "ISOLATED":
                        continue

                    if system_id == event["destination_system"]:
                        system["status"] = (
                            "SUSPICIOUS"
                            if trust_result["trust_status"] == "SUSPICIOUS"
                            else "EXPOSED"
                        )

                    elif system["status"] != "SUSPICIOUS":
                        system["status"] = "EXPOSED"

        # Keep ground truth private for evaluation
        ground_truth.append({
            "event_id": event["event_id"],
            "is_manipulated": event["is_manipulated"]
        })

        events.append(event)

        # Prevent unlimited memory growth
        if len(events) > 1000:
            events.pop(0)
            ground_truth.pop(0)

        await asyncio.sleep(EVENT_INTERVAL)


@app.get("/")
def home():
    return {
        "message": "TRUSTCASCADE backend running"
    }


@app.post("/simulation/start")
async def start_simulation():
    global simulation_task, simulation_running

    if simulation_running:
        return {
            "message": "Simulation is already running"
        }

    simulation_running = True
    simulation_task = asyncio.create_task(run_simulation())

    return {
        "message": "Simulation started"
    }


@app.post("/simulation/stop")
async def stop_simulation():
    global simulation_task, simulation_running

    simulation_running = False

    if simulation_task:
        simulation_task.cancel()
        simulation_task = None

    return {
        "message": "Simulation stopped"
    }


@app.get("/simulation/status")
def simulation_status():
    return {
        "running": simulation_running,
        "total_events": len(events),
        "total_systems": len(systems)
    }


@app.get("/systems")
def get_systems():
    return systems


@app.get("/dependencies")
def get_dependencies():
    return dependencies


@app.get("/events")
def get_events():
    # Do not expose generator ground truth to the detector
    return [
        {
            key: value
            for key, value in event.items()
            if key != "is_manipulated"
        }
        for event in events[-100:]
    ]


@app.patch("/systems/{system_id}/parameters")
def update_system_parameters(system_id: str, updates: dict):

    # Find the selected system
    system = next(
        (s for s in systems if s["system_id"] == system_id),
        None
    )

    if system is None:
        raise HTTPException(
            status_code=404,
            detail="System not found"
        )

    allowed_parameters = {
        "operational_importance",
        "data_sensitivity",
        "dependency_criticality",
        "financial_impact",
        "recovery_cost",
        "risk_tolerance",
        "available_capacity",
        "current_workload",
        "resource_allocated"
    }

    # Validate parameter names and values
    for key, value in updates.items():

        if key not in allowed_parameters:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid parameter: {key}"
            )

        if not isinstance(value, (int, float)) or isinstance(value, bool):
            raise HTTPException(
                status_code=400,
                detail=f"{key} must be a number"
            )

        if key in allowed_parameters - {
            "available_capacity",
            "current_workload",
            "resource_allocated"
        }:
            if not 1 <= value <= 10:
                raise HTTPException(
                    status_code=400,
                    detail=f"{key} must be between 1 and 10"
                )
        else:
            if not 0 <= value <= 100:
                raise HTTPException(
                    status_code=400,
                    detail=f"{key} must be between 0 and 100"
                )

    # Update only supplied parameters
    system["parameters"].update(updates)

    return {
        "message": "System parameters updated successfully",
        "system_id": system_id,
        "parameters": system["parameters"]
    }


@app.patch("/data/{data_id}/approve-update")
def approve_data_update(data_id: str, request: dict):

    update_source = request.get("update_source")
    updated_payload = request.get("updated_payload")

    if not update_source or not isinstance(updated_payload, dict):
        raise HTTPException(
            status_code=400,
            detail="Update source and updated payload are required"
        )

    result = approve_update(
        data_id=data_id,
        updated_payload=updated_payload,
        update_source=update_source,
        trusted_data=TRUSTED_DATA,
        trusted_hashes=trusted_hashes,
        trusted_metadata=TRUSTED_METADATA
    )

    if not result["approved"]:
        raise HTTPException(
            status_code=400,
            detail=result["message"]
        )

    return result


@app.post("/workload/redistribute/{system_id}")
def redistribute_system_workload(system_id: str):
    result = redistribute_workload(
        system_id,
        systems,
        scc_information=scc_information
    )

    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])

    return result


@app.post("/resources/allocate/{target_system_id}")
def allocate_system_resources(target_system_id: str, workload_allocated: float):
    result = allocate_resources(
        target_system_id,
        systems,
        workload_allocated
    )

    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])

    return result



@app.post("/ecosystem/respond/{system_id}")
def generate_ecosystem_response(
    system_id: str,
    custom_weights: dict = None
):

    workload_result = redistribute_workload(
        system_id,
        systems,
        custom_weights=custom_weights,
        scc_information=scc_information
    )

    if "error" in workload_result:
        raise HTTPException(
            status_code=400,
            detail=workload_result["error"]
        )

    resource_result = allocate_resources(
        system_id,
        systems,
        workload_result["redistribution_plan"]
    )

    if "error" in resource_result:
        raise HTTPException(
            status_code=400,
            detail=resource_result["error"]
        )

    return {
        "workload_result": workload_result,
        "resource_result": resource_result
    }

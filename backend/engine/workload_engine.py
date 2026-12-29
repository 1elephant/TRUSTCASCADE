
def redistribute_workload(
    isolated_system_id,
    systems,
    custom_weights=None,
    scc_information=None
):
    weights = custom_weights or {
        "operational_importance": 0.20,
        "dependency_criticality": 0.20,
        "financial_impact": 0.20,
        "recovery_cost": 0.20,
        "risk_tolerance": 0.20
    }

    required_weights = {
        "operational_importance",
        "dependency_criticality",
        "financial_impact",
        "recovery_cost",
        "risk_tolerance"
    }

    if set(weights.keys()) != required_weights:
        return {"error": "Invalid weight parameters"}

    if any(
        not isinstance(value, (int, float))
        or isinstance(value, bool)
        or value < 0
        or value > 1
        for value in weights.values()
    ):
        return {"error": "Weights must be between 0 and 1"}

    if abs(sum(weights.values()) - 1.0) > 0.0001:
        return {"error": "Weights must add up to 1 (100%)"}

    if scc_information is None:
        return {"error": "SCC information is required"}

    isolated_system = next(
        (
            system for system in systems
            if system["system_id"] == isolated_system_id
        ),
        None
    )

    if isolated_system is None:
        return {"error": "System not found"}

    if isolated_system_id not in scc_information:
        return {"error": "SCC information not found"}

    source_component = scc_information[isolated_system_id]["component_id"]

    workload = isolated_system["parameters"]["current_workload"]

    if not isinstance(workload, int) or isinstance(workload, bool) or workload < 0:
        return {"error": "Workload must be a non-negative whole number"}

    candidates = []
    same_scc_candidates = []

    for system in systems:
        system_id = system["system_id"]

        if system_id == isolated_system_id:
            continue

        if system["status"] != "ACTIVE":
            continue

        if system_id not in scc_information:
            return {"error": f"SCC information not found for {system_id}"}

        parameters = system["parameters"]

        capacity = (
            parameters["available_capacity"]
            - parameters["current_workload"]
        )

        if capacity <= 0:
            continue

        if not isinstance(capacity, int) or isinstance(capacity, bool):
            return {"error": "System capacities must be whole numbers"}

        base_cost = (
            parameters["operational_importance"] * weights["operational_importance"]
            + parameters["dependency_criticality"] * weights["dependency_criticality"]
            + parameters["financial_impact"] * weights["financial_impact"]
            + parameters["recovery_cost"] * weights["recovery_cost"]
            + (10 - parameters["risk_tolerance"]) * weights["risk_tolerance"]
        )

        candidate = {
            "system_id": system_id,
            "capacity": capacity,
            "marginal_costs": [],
            "allocation": 0
        }

        for unit in range(1, capacity + 1):
            projected_workload = parameters["current_workload"] + unit

            utilisation = (
                projected_workload / parameters["available_capacity"]
            ) * 10

            marginal_cost = base_cost + utilisation * 0.20

            candidate["marginal_costs"].append(marginal_cost)

        if scc_information[system_id]["component_id"] == source_component:
            same_scc_candidates.append(candidate)
        else:
            candidates.append(candidate)

    outside_capacity = sum(
        candidate["capacity"] for candidate in candidates
    )

    if outside_capacity < workload:
        candidates.extend(same_scc_candidates)

    if workload == 0:
        return {
            "isolated_system": isolated_system_id,
            "workload_to_redistribute": 0,
            "weights_used": weights,
            "redistribution_plan": [],
            "total_allocation_cost": 0,
            "unallocated_workload": 0
        }

    if not candidates:
        return {
            "isolated_system": isolated_system_id,
            "workload_to_redistribute": workload,
            "weights_used": weights,
            "redistribution_plan": [],
            "total_allocation_cost": 0,
            "unallocated_workload": workload
        }

    # FIX: Allocate as much workload as the available capacity allows.
    target_workload = min(
        workload,
        sum(candidate["capacity"] for candidate in candidates)
    )

    candidates.sort(
        key=lambda candidate: candidate["marginal_costs"][0]
    )

    prefix_costs = []

    for candidate in candidates:
        prefix = [0]

        for cost in candidate["marginal_costs"]:
            prefix.append(prefix[-1] + cost)

        prefix_costs.append(prefix)

    best_cost = float("inf")
    best_allocation = [0] * len(candidates)

    initial_allocation = [0] * len(candidates)
    marginal_units = []

    for i, candidate in enumerate(candidates):
        for unit, cost in enumerate(candidate["marginal_costs"], start=1):
            marginal_units.append((cost, i, unit))

    marginal_units.sort(key=lambda item: item[0])

    remaining = target_workload
    initial_cost = 0

    for cost, candidate_index, unit in marginal_units:
        if remaining == 0:
            break

        if unit != initial_allocation[candidate_index] + 1:
            continue

        initial_allocation[candidate_index] += 1
        initial_cost += cost
        remaining -= 1

    if remaining == 0:
        best_cost = initial_cost
        best_allocation = initial_allocation[:]

    def calculate_lower_bound(start_index, remaining_units):
        possible_costs = []

        for i in range(start_index, len(candidates)):
            possible_costs.extend(
                candidates[i]["marginal_costs"]
            )

        if len(possible_costs) < remaining_units:
            return float("inf")

        possible_costs.sort()

        return sum(possible_costs[:remaining_units])

    current_allocation = [0] * len(candidates)

    def branch_and_bound(index, remaining_units, current_cost):
        nonlocal best_cost, best_allocation

        if remaining_units == 0:
            if current_cost < best_cost:
                best_cost = current_cost
                best_allocation = current_allocation[:]
            return

        if index == len(candidates):
            return

        if current_cost >= best_cost:
            return

        lower_bound = calculate_lower_bound(
            index,
            remaining_units
        )

        if current_cost + lower_bound >= best_cost:
            return

        candidate = candidates[index]

        maximum = min(
            candidate["capacity"],
            remaining_units
        )

        for allocated in range(maximum, -1, -1):
            remaining = remaining_units - allocated

            next_cost = (
                current_cost + prefix_costs[index][allocated]
            )

            if next_cost >= best_cost:
                continue

            if remaining > 0:
                future_bound = calculate_lower_bound(
                    index + 1,
                    remaining
                )

                if next_cost + future_bound >= best_cost:
                    continue

            current_allocation[index] = allocated

            branch_and_bound(
                index + 1,
                remaining,
                next_cost
            )

        current_allocation[index] = 0

    # FIX: Search for the maximum feasible allocation, not the full workload.
    branch_and_bound(0, target_workload, 0)

    redistribution_plan = []

    for i, allocated in enumerate(best_allocation):
        if allocated > 0:
            redistribution_plan.append({
                "target_system": candidates[i]["system_id"],
                "workload_allocated": allocated,
                "allocation_cost": round(
                    prefix_costs[i][allocated], 2
                )
            })

    allocated_total = sum(best_allocation)

    return {
        "isolated_system": isolated_system_id,
        "workload_to_redistribute": workload,
        "weights_used": weights,
        "redistribution_plan": redistribution_plan,
        "total_allocation_cost": round(best_cost, 2)
            if allocated_total > 0 else 0,
        "unallocated_workload": workload - allocated_total
    }




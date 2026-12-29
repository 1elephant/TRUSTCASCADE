
def allocate_resources(
    isolated_system_id,
    systems,
    redistribution_plan
):

    isolated_system = next(
        (
            system for system in systems
            if system["system_id"] == isolated_system_id
        ),
        None
    )

    if isolated_system is None:
        return {"error": "Isolated system not found"}

    total_resources = isolated_system["parameters"]["resource_allocated"]

    total_workload = sum(
        item["workload_allocated"]
        for item in redistribution_plan
    )

    if total_workload == 0:
        return {
            "isolated_system": isolated_system_id,
            "resources_to_redistribute": total_resources,
            "resource_plan": []
        }

    resource_plan = []

    for item in redistribution_plan:

        workload_share = (
            item["workload_allocated"] / total_workload
        )

        resources = total_resources * workload_share

        resource_plan.append({
            "target_system": item["target_system"],
            "workload_allocated": item["workload_allocated"],
            "resource_allocated": round(resources, 2)
        })

    return {
        "isolated_system": isolated_system_id,
        "resources_to_redistribute": total_resources,
        "resource_plan": resource_plan
    }



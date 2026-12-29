from collections import deque
def trace_cascade(entry_system, dependencies, systems, payload, consumed_by_system=None):

    # Build adjacency list
    graph = {}

    for dependency in dependencies:
        source = dependency["source_system"]
        destination = dependency["destination_system"]

        graph.setdefault(source, []).append(destination)

    # Build system information lookup
    system_lookup = {
        system["system_id"]: system
        for system in systems
    }

    visited = {entry_system}
    queue = deque([entry_system])

    exposed_systems = []
    field_relevant_systems = []
    propagation_paths = []

    # Check whether the entry system uses incoming payload fields
    entry_details = system_lookup.get(entry_system)

    if entry_details:
        entry_relevant_fields = [
            field
            for field in entry_details["consumed_fields"]
            if field in payload
        ]

        if entry_relevant_fields:
            field_relevant_systems.append({
                "system_id": entry_system,
                "relevant_fields": entry_relevant_fields
            })

    while queue:

        current_system = queue.popleft()

        for neighbour in graph.get(current_system, []):

            if neighbour in visited:
                continue

            visited.add(neighbour)
            queue.append(neighbour)

            exposed_systems.append(neighbour)

            # Check which payload fields this system consumes
            system = system_lookup.get(neighbour)

            if system:
                consumed_fields = [
                    field
                    for field in system["consumed_fields"]
                    if field in payload
                ]

                if consumed_fields:
                    field_relevant_systems.append({
                        "system_id": neighbour,
                        "relevant_fields": consumed_fields
                    })

            propagation_paths.append({
                "source": current_system,
                "destination": neighbour
            })
    actually_consumed_systems = []

    if consumed_by_system is not None:
        actually_consumed_systems.append(consumed_by_system)

    return {
        "entry_system": entry_system,
        "exposed_systems": exposed_systems,
        "field_relevant_systems": field_relevant_systems,
        "total_field_relevant": len(field_relevant_systems),
        "actually_consumed_systems": actually_consumed_systems,
        "total_actually_consumed": len(actually_consumed_systems),
        "propagation_paths": propagation_paths,
        "total_exposed": len(exposed_systems),
    }



if __name__ == "__main__":

    test_dependencies = [
        {"source_system": "S01", "destination_system": "S02"},
        {"source_system": "S01", "destination_system": "S03"},
        {"source_system": "S02", "destination_system": "S04"},
        {"source_system": "S03", "destination_system": "S04"},
        {"source_system": "S04", "destination_system": "S05"}
    ]

    test_systems = [
        {
            "system_id": "S02",
            "consumed_fields": ["user_id", "access_level"]
        },
        {
            "system_id": "S03",
            "consumed_fields": ["status", "version"]
        },
        {
            "system_id": "S04",
            "consumed_fields": ["access_level"]
        },
        {
            "system_id": "S05",
            "consumed_fields": ["version"]
        }
    ]

    test_payload = {
        "user_id": "U001",
        "access_level": "admin"
    }

    result = trace_cascade(
        "S01",
        test_dependencies,
        test_systems,
        test_payload
    )

    print(result)

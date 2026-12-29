
def calculate_scc_scores(systems, dependencies):
    graph = {
        system["system_id"]: []
        for system in systems
    }

    for dependency in dependencies:
        source = dependency["source_system"]
        destination = dependency["destination_system"]

        graph[source].append(destination)

    index = 0
    stack = []
    on_stack = set()
    indices = {}
    low_links = {}
    components = []

    def strong_connect(node):
        nonlocal index

        indices[node] = index
        low_links[node] = index
        index += 1

        stack.append(node)
        on_stack.add(node)

        for neighbour in graph[node]:

            if neighbour not in indices:
                strong_connect(neighbour)

                low_links[node] = min(
                    low_links[node],
                    low_links[neighbour]
                )

            elif neighbour in on_stack:
                low_links[node] = min(
                    low_links[node],
                    indices[neighbour]
                )

        if low_links[node] == indices[node]:

            component = []

            while True:
                member = stack.pop()
                on_stack.remove(member)
                component.append(member)

                if member == node:
                    break

            components.append(component)

    for node in graph:
        if node not in indices:
            strong_connect(node)

    total_systems = len(systems)
    scc_information = {}

    for component in components:

        component_size = len(component)
        component_id = min(component)

        if total_systems > 1:
            scc_score = (
                (component_size - 1)
                / (total_systems - 1)
            ) * 100
        else:
            scc_score = 0

        for system_id in component:
            scc_information[system_id] = {
                "component_id": component_id,
                "scc_size": component_size,
                "scc_score": round(scc_score, 2)
            }

    return scc_information


def calculate_impact(system, is_exposed, scc_score=0):

    parameters = system["parameters"]

    score = (
        parameters["operational_importance"] * 0.17
        + parameters["data_sensitivity"] * 0.17
        + parameters["dependency_criticality"] * 0.17
        + parameters["financial_impact"] * 0.1275
        + parameters["recovery_cost"] * 0.1275
        + (10 - parameters["risk_tolerance"]) * 0.085
        + (scc_score / 10) * 0.15
    )

    if not is_exposed:
        score = 0

    impact_score = round(score * 10, 2)

    if impact_score >= 70:
        impact_level = "HIGH"
    elif impact_score >= 40:
        impact_level = "MEDIUM"
    elif impact_score > 0:
        impact_level = "LOW"
    else:
        impact_level = "NONE"

    return {
        "system_id": system["system_id"],
        "impact_score": impact_score,
        "impact_level": impact_level,
        "scc_score": scc_score
    }


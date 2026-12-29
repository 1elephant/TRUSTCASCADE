
import random
from simulation.config import SYSTEM_IDS



def generate_systems():
    systems = []

    system_profiles = [
        ("S01", "Identity Management", "Department A", "Manages user identities and privileges", ["user_id", "access_level"]),
        ("S02", "Access Policy Engine", "Department A", "Evaluates access permissions", ["user_id", "access_level"]),
        ("S03", "Analytics Platform", "Department A", "Analyses user and system activity", ["user_id", "status", "access_level"]),
        ("S04", "User Management", "Department A", "Maintains user records and status", ["user_id", "status"]),
        ("S05", "Configuration Manager", "Department A", "Maintains system configurations", ["version", "status"]),

        ("S06", "API Gateway", "Department B", "Handles incoming API requests", ["user_id", "access_level"]),
        ("S07", "Audit Service", "Department B", "Records system and user activities", ["user_id", "status", "access_level"]),
        ("S08", "Session Manager", "Department B", "Manages user sessions", ["user_id", "access_level"]),
        ("S09", "Notification Service", "Department B", "Manages system notifications", ["user_id", "status"]),
        ("S10", "Database Service", "Department B", "Stores and manages application data", ["version", "status", "access_level"]),

        ("S11", "Monitoring Service", "Department C", "Monitors system health", ["status", "version"]),
        ("S12", "Payment Service", "Department C", "Processes authorised payment operations", ["user_id", "access_level"]),
        ("S13", "Reporting Service", "Department C", "Generates operational reports", ["user_id", "status", "access_level"]),
        ("S14", "Security Intelligence", "Department C", "Analyses security-related events", ["user_id", "status", "access_level"]),
        ("S15", "Backup Service", "Department C", "Maintains system backups", ["version", "status"])
    ]

    for system_id, name, department, function, consumed_fields in system_profiles:

        systems.append({
            "system_id": system_id,
            "name": name,
            "department": department,
            "function": function,
            "consumed_fields": consumed_fields,
            "status": "ACTIVE",

            "parameters": {
                "operational_importance": {
                    "S01": 9, "S02": 10, "S03": 5, "S04": 7, "S05": 7,
                    "S06": 9, "S07": 8, "S08": 8, "S09": 4, "S10": 10,
                    "S11": 8, "S12": 10, "S13": 6, "S14": 9, "S15": 8
                }[system_id],

                "data_sensitivity": {
                    "S01": 9, "S02": 10, "S03": 5, "S04": 7, "S05": 6,
                    "S06": 8, "S07": 8, "S08": 8, "S09": 3, "S10": 10,
                    "S11": 6, "S12": 9, "S13": 6, "S14": 9, "S15": 7
                }[system_id],

                "dependency_criticality": {
                    "S01": 9, "S02": 10, "S03": 5, "S04": 6, "S05": 7,
                    "S06": 10, "S07": 7, "S08": 8, "S09": 4, "S10": 10,
                    "S11": 8, "S12": 9, "S13": 5, "S14": 8, "S15": 8
                }[system_id],

                "financial_impact": {
                    "S01": 7, "S02": 8, "S03": 5, "S04": 5, "S05": 6,
                    "S06": 9, "S07": 6, "S08": 7, "S09": 3, "S10": 10,
                    "S11": 6, "S12": 10, "S13": 5, "S14": 8, "S15": 7
                }[system_id],

                "recovery_cost": {
                    "S01": 8, "S02": 9, "S03": 4, "S04": 5, "S05": 6,
                    "S06": 8, "S07": 5, "S08": 7, "S09": 3, "S10": 10,
                    "S11": 6, "S12": 9, "S13": 4, "S14": 8, "S15": 8
                }[system_id],

                "risk_tolerance": {
                    "S01": 3, "S02": 2, "S03": 6, "S04": 5, "S05": 5,
                    "S06": 3, "S07": 4, "S08": 4, "S09": 7, "S10": 2,
                    "S11": 4, "S12": 2, "S13": 6, "S14": 2, "S15": 3
                }[system_id],

                "available_capacity": 100,
                "current_workload": 40,
                "resource_allocated": 100
            }
        })

    return systems


def generate_dependencies():
    dependencies = []

    for source in SYSTEM_IDS:
        for destination in SYSTEM_IDS:

            # No self-connections
            if source == destination:
                continue

            # Every possible directed edge has 50% probability
            if random.random() < 0.2:
                dependencies.append({
                    "source_system": source,
                    "destination_system": destination,
                    "dependency_type": "DATA_FLOW"
                })

    return dependencies


def initialize_ecosystem():
    systems = generate_systems()
    dependencies = generate_dependencies()

    return systems, dependencies

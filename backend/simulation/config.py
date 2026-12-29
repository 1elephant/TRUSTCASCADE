
# TRUSTCASCADE - Simulation Configuration

NUM_SYSTEMS = 15
NUM_USERS = 100
NUM_SERVICES = 30

EVENT_INTERVAL = 3  # seconds between generated events

MANIPULATION_PROBABILITY = 0.10

SYSTEM_IDS = [
    f"S{i:02d}" for i in range(1, NUM_SYSTEMS + 1)
]

USER_IDS = [
    f"U{i:03d}" for i in range(1, NUM_USERS + 1)
]

SERVICE_IDS = [
    f"SERVICE{i:02d}" for i in range(1, NUM_SERVICES + 1)
]

ACTION_TYPES = [
    "READ",
    "WRITE",
    "UPDATE",
    "DELETE",
    "TRANSFER",
    "API_REQUEST"
]

DATA_TYPES = [
    "USER_RECORD",
    "CONFIGURATION",
    "ACCESS_POLICY",
    "API_RESPONSE",
    "SYSTEM_METADATA"
]


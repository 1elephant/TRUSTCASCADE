
import random
import uuid
from datetime import datetime, timezone

from simulation.config import (
    SYSTEM_IDS,
    USER_IDS,
    SERVICE_IDS,
    ACTION_TYPES,
    DATA_TYPES,
    MANIPULATION_PROBABILITY
)


# Trusted baseline records
TRUSTED_DATA = {}
TRUSTED_METADATA = {}



def initialize_trusted_data():
    """Create original trusted data and its metadata."""

    TRUSTED_DATA.clear()
    TRUSTED_METADATA.clear()

    for i in range(1, 101):
        data_id = f"D{i:03d}"

        TRUSTED_DATA[data_id] = {
            "user_id": f"U{i:03d}",
            "version": 1,
            "status": "active",
            "access_level": "restricted"
        }

        owner_system = SYSTEM_IDS[(i - 1) % len(SYSTEM_IDS)]

        TRUSTED_METADATA[data_id] = {
            "owner_system": owner_system,
            "authorised_sources": [owner_system],
            "approved_version": 1
        }

    return TRUSTED_DATA



def generate_event(dependencies):
    """Generate one event in the software ecosystem."""

    event_id = str(uuid.uuid4())

    # Select event origin
    is_user = random.random() < 0.5

    if is_user:
        actor_id = random.choice(USER_IDS)
        actor_type = "USER"
        event_type = "USER_ACTION"
    else:
        actor_id = random.choice(SERVICE_IDS)
        actor_type = "SERVICE"
        event_type = "SYSTEM_EVENT"

    # Select systems
    source_system = random.choice(SYSTEM_IDS)

    possible_destinations = [
        d["destination_system"]
        for d in dependencies
        if d["source_system"] == source_system
    ]

    destination_system = (
        random.choice(possible_destinations)
        if possible_destinations
        else source_system
    )

    # Select existing data
    data_id = random.choice(list(TRUSTED_DATA.keys()))

    actual_origin = TRUSTED_METADATA[data_id]["owner_system"]

    data_origin_system = actual_origin

    # Occasionally simulate a false origin claim
    if random.random() < 0.05:
        possible_origins = [
            system_id for system_id in SYSTEM_IDS
            if system_id != actual_origin
        ]

        data_origin_system = random.choice(possible_origins)
    original_payload = TRUSTED_DATA[data_id].copy()
    incoming_payload = original_payload.copy()

    is_manipulated = (
        random.random() < MANIPULATION_PROBABILITY
    )

    if is_manipulated:
        incoming_payload["access_level"] = "admin"

    # Generate a claimed data version
    claimed_version = incoming_payload["version"]

    # Occasionally simulate an inconsistent version claim
    if random.random() < 0.05:
        claimed_version += 1

    return {
        "event_id": event_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "event_type": event_type,
        "actor_id": actor_id,
        "actor_type": actor_type,
        "source_system": source_system,
        "data_origin_system": data_origin_system,
        "data_version": claimed_version,
        "destination_system": destination_system,
        "consumption_record": {
            "system_id": None,
            "data_id": data_id,
            "event_id": event_id,
            "status": "PENDING"
        },
        "action_type": random.choice(ACTION_TYPES),
        "data_id": data_id,
        "data_type": random.choice(DATA_TYPES),
        "payload": incoming_payload,
        "is_manipulated": is_manipulated
    }

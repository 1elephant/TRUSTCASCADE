import hashlib
import json


def generate_hash(payload):
    serialized_data = json.dumps(
        payload,
        sort_keys=True
    )

    return hashlib.sha256(
        serialized_data.encode("utf-8")
    ).hexdigest()


def verify_integrity(
    incoming_payload,
    trusted_hash,
    incoming_origin,
    incoming_version,
    trusted_metadata
):

    # Check payload integrity
    incoming_hash = generate_hash(incoming_payload)

    integrity_valid = incoming_hash == trusted_hash

    # Check original data source
    provenance_valid = (
        incoming_origin == trusted_metadata["owner_system"]
    )

    # Check data version
    version_valid = (
        incoming_version == trusted_metadata["approved_version"]
        and incoming_payload.get("version") == incoming_version
    )

    # Determine trust status
    if not provenance_valid:
        status = "SUSPICIOUS"
        message = "Data origin does not match registered owner"

    elif not integrity_valid:
        status = "SUSPICIOUS"
        message = "Payload differs from trusted baseline"

    elif not version_valid:
        status = "NEEDS_REVIEW"
        message = "Data version is inconsistent"

    else:
        status = "VERIFIED"
        message = "Integrity, provenance and version checks passed"

    return {
        "integrity": "MATCH" if integrity_valid else "MISMATCH",
        "provenance": "VALID" if provenance_valid else "INVALID",
        "version": "VALID" if version_valid else "INVALID",
        "trust_status": status,
        "message": message
    }


def create_trusted_hashes(trusted_data):

    trusted_hashes = {}

    for data_id, payload in trusted_data.items():

        trusted_hashes[data_id] = generate_hash(payload)

    return trusted_hashes


def approve_update(
    data_id,
    updated_payload,
    update_source,
    trusted_data,
    trusted_hashes,
    trusted_metadata
):
    # Check whether the data record exists
    if data_id not in trusted_data:
        return {
            "approved": False,
            "message": "Unknown data record"
        }

    metadata = trusted_metadata[data_id]

    # Check whether the source is authorised
    if update_source not in metadata["authorised_sources"]:
        return {
            "approved": False,
            "message": "Update source is not authorised"
        }

    # Check whether the new version is exactly the next version
    expected_version = metadata["approved_version"] + 1

    if updated_payload.get("version") != expected_version:
        return {
            "approved": False,
            "message": f"Expected version {expected_version}"
        }

    # Approve and update the trusted record
    trusted_data[data_id] = updated_payload.copy()

    trusted_hashes[data_id] = generate_hash(updated_payload)

    metadata["approved_version"] = expected_version

    return {
        "approved": True,
        "message": "Authorised update approved",
        "data_id": data_id,
        "approved_version": expected_version
    }

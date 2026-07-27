import os
from datetime import datetime, timezone

THRESHOLD_CRITICAL = float(os.getenv("CROWD_THRESHOLD_CRITICAL", 120))
THRESHOLD_HIGH     = float(os.getenv("CROWD_THRESHOLD_HIGH", 100))
THRESHOLD_MEDIUM   = float(os.getenv("CROWD_THRESHOLD_MEDIUM", 85))


def _now_iso():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _error(reason):
    return {
        "agent": "CrowdIntelligenceAgent",
        "status": "error",
        "severity": None,
        "reason": reason,
        "recommendations": [],
        "data": {},
        "timestamp": _now_iso(),
    }


def crowd_intelligence_agent(queue, capacity, incoming_group=0):
    try:
        queue = float(queue)
        capacity = float(capacity)
        incoming_group = float(incoming_group)
    except (TypeError, ValueError):
        return _error("queue, capacity and incoming_group must be numbers")

    if capacity <= 0:
        return _error("capacity must be greater than 0")
    if queue < 0 or incoming_group < 0:
        return _error("queue and incoming_group cannot be negative")

    projected_queue = queue + incoming_group
    occupancy_pct = (projected_queue / capacity) * 100

    if occupancy_pct >= THRESHOLD_CRITICAL:
        severity = "CRITICAL"
        reason = "Queue has critically exceeded gate capacity. Immediate action required."
        recommendations = [
            "IMMEDIATELY halt incoming group entry",
            "Activate emergency crowd dispersal protocol",
            "Alert security and event management",
            "Open all available entry gates",
        ]
    elif occupancy_pct >= THRESHOLD_HIGH:
        severity = "HIGH"
        reason = "Queue will exceed gate capacity."
        recommendations = [
            "Increase entry processing speed",
            "Deploy more volunteers",
            "Open additional entry gate if available",
        ]
    elif occupancy_pct >= THRESHOLD_MEDIUM:
        severity = "MEDIUM"
        reason = "Queue is approaching capacity limit."
        recommendations = [
            "Monitor closely",
            "Prepare additional volunteers on standby",
        ]
    else:
        severity = "LOW"
        reason = "Queue is within safe limits."
        recommendations = []

    return {
        "agent": "CrowdIntelligenceAgent",
        "status": "ok",
        "severity": severity,
        "reason": reason,
        "recommendations": recommendations,
        "data": {
            "queue": queue,
            "capacity": capacity,
            "incoming_group": incoming_group,
            "projected_queue": projected_queue,
            "occupancy_pct": round(occupancy_pct, 1),
        },
        "timestamp": _now_iso(),
    }

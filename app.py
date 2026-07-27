import os
import json
from datetime import datetime, timezone
from flask import Flask, request, jsonify
from flask_cors import CORS
from crowd_agent import crowd_intelligence_agent

app = Flask(__name__)
CORS(app)

LOG_FILE = os.getenv("CROWD_LOG_FILE", "crowd_history.json")


def _load_history():
    if not os.path.exists(LOG_FILE):
        return []
    with open(LOG_FILE, "r") as f:
        return json.load(f)


def _save_history(history):
    with open(LOG_FILE, "w") as f:
        json.dump(history[-200:], f, indent=2)  # keep last 200 entries


@app.route("/api/crowd", methods=["POST"])
def crowd():
    body = request.get_json(silent=True) or {}
    result = crowd_intelligence_agent(
        body.get("queue"),
        body.get("capacity"),
        body.get("incoming_group", 0),
    )
    # persist every result (including errors) for Analytics Agent
    history = _load_history()
    history.append(result)
    _save_history(history)

    return jsonify(result)


@app.route("/api/crowd/history", methods=["GET"])
def history():
    limit = min(int(request.args.get("limit", 50)), 200)
    return jsonify(_load_history()[-limit:])


@app.route("/api/crowd/history", methods=["DELETE"])
def clear_history():
    _save_history([])
    return jsonify({"cleared": True})


# Orchestrator hook — called by the Orchestrator, not the UI
@app.route("/api/crowd/orchestrator", methods=["POST"])
def orchestrator_hook():
    body = request.get_json(silent=True) or {}
    result = crowd_intelligence_agent(
        body.get("queue"),
        body.get("capacity"),
        body.get("incoming_group", 0),
    )
    history = _load_history()
    history.append(result)
    _save_history(history)

    # Only forward MEDIUM / HIGH / CRITICAL to Communication Agent
    should_alert = result["status"] == "ok" and result["severity"] in ("MEDIUM", "HIGH", "CRITICAL")
    return jsonify({**result, "should_alert": should_alert})


if __name__ == "__main__":
    port = int(os.getenv("CROWD_PORT", 5000))
    app.run(debug=True, port=port, use_reloader=False)

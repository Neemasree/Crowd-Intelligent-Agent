import os
from datetime import datetime, timezone
from dotenv import load_dotenv
from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from bson import ObjectId
from crowd_agent import crowd_intelligence_agent

load_dotenv()

app = Flask(__name__)
CORS(app)

client = MongoClient(os.getenv("MONGO_URI", "mongodb://localhost:27017"))
db = client[os.getenv("MONGO_DB", "crowd_agent")]
collection = db["history"]
state_col = db["state"]


def _get_current_queue():
    doc = state_col.find_one({"_id": "queue_state"})
    return doc["current_queue"] if doc else None


def _save_current_queue(value):
    state_col.update_one({"_id": "queue_state"}, {"$set": {"current_queue": value}}, upsert=True)


def _serialize(doc):
    doc["_id"] = str(doc["_id"])
    return doc


@app.route("/api/crowd", methods=["POST"])
def crowd():
    body = request.get_json(silent=True) or {}
    saved_queue = _get_current_queue()
    queue = body.get("queue") if body.get("queue") is not None else saved_queue
    result = crowd_intelligence_agent(
        queue,
        body.get("capacity"),
        body.get("incoming_group", 0),
    )
    if result["status"] == "ok":
        _save_current_queue(result["data"]["projected_queue"])
    collection.insert_one({**result})
    return jsonify({**result, "saved_queue": _get_current_queue()})


@app.route("/api/crowd/history", methods=["GET"])
def history():
    limit = min(int(request.args.get("limit", 50)), 200)
    docs = list(collection.find().sort("timestamp", -1).limit(limit))
    return jsonify([_serialize(d) for d in docs])


@app.route("/api/crowd/state", methods=["GET"])
def get_state():
    return jsonify({"current_queue": _get_current_queue()})


@app.route("/api/crowd/history", methods=["DELETE"])
def clear_history():
    collection.delete_many({})
    state_col.delete_many({})
    return jsonify({"cleared": True})


@app.route("/api/crowd/orchestrator", methods=["POST"])
def orchestrator_hook():
    body = request.get_json(silent=True) or {}
    saved_queue = _get_current_queue()
    queue = body.get("queue") if body.get("queue") is not None else saved_queue
    result = crowd_intelligence_agent(
        queue,
        body.get("capacity"),
        body.get("incoming_group", 0),
    )
    if result["status"] == "ok":
        _save_current_queue(result["data"]["projected_queue"])
    collection.insert_one({**result})
    should_alert = result["status"] == "ok" and result["severity"] in ("MEDIUM", "HIGH", "CRITICAL")
    return jsonify({**result, "should_alert": should_alert})


if __name__ == "__main__":
    port = int(os.getenv("CROWD_PORT", 5000))
    app.run(debug=True, port=port, use_reloader=False)

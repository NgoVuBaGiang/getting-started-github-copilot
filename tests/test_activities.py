from fastapi.testclient import TestClient
import pytest

from src import app as app_module

client = TestClient(app_module.app)


def test_get_activities():
    resp = client.get("/activities")
    assert resp.status_code == 200
    data = resp.json()
    assert isinstance(data, dict)
    # Basic sanity: known activity exists
    assert "Chess Club" in data


def test_signup_and_delete_flow():
    activity = "Chess Club"
    email = "teststudent@example.com"

    # Ensure not pre-registered
    resp = client.get("/activities")
    assert resp.status_code == 200
    before = resp.json()
    if email in before[activity]["participants"]:
        # remove if present to make test idempotent
        client.delete(f"/activities/{activity}/participants?email={email}")

    # Sign up
    resp = client.post(f"/activities/{activity}/signup?email={email}")
    assert resp.status_code == 200
    body = resp.json()
    assert "Signed up" in body["message"]

    # Confirm participant added
    resp = client.get("/activities")
    assert resp.status_code == 200
    data = resp.json()
    assert email in data[activity]["participants"]

    # Delete participant
    resp = client.delete(f"/activities/{activity}/participants?email={email}")
    assert resp.status_code == 200
    body = resp.json()
    assert "Removed" in body["message"]

    # Confirm removed
    resp = client.get("/activities")
    assert resp.status_code == 200
    data = resp.json()
    assert email not in data[activity]["participants"]

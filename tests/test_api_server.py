"""HTTP-level checks for the local-only mock payment adapter."""
from __future__ import annotations

import json
import threading
import unittest
from http.server import ThreadingHTTPServer
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import api_server


class MockApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), api_server.Handler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base_url = f"http://127.0.0.1:{cls.server.server_address[1]}"

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=2)

    def setUp(self) -> None:
        self.previous_callback_secret = api_server.CALLBACK_SECRET
        with api_server.lock:
            api_server.transactions.clear()
            api_server.idempotency.clear()
        api_server.CALLBACK_SECRET = "unit-test-only-secret"

    def tearDown(self) -> None:
        api_server.CALLBACK_SECRET = self.previous_callback_secret

    def call(self, method: str, path: str, payload: dict | None = None, headers: dict | None = None):
        body = None if payload is None else json.dumps(payload).encode("utf-8")
        request = Request(
            self.base_url + path,
            data=body,
            method=method,
            headers={"Content-Type": "application/json", **(headers or {})},
        )
        try:
            with urlopen(request, timeout=3) as response:
                return response.status, json.loads(response.read())
        except HTTPError as error:
            return error.code, json.loads(error.read())

    def initiate(self, key: str = "test-idempotency-key", **overrides):
        payload = {
            "currency": "IRR",
            "items": [
                {"code": "mosque-current", "amount": 2_500_000},
                {"code": "sadaqa", "amount": 1_500_000},
            ],
            "province_id": 106,
            "city_id": 1060001001270,
        }
        payload.update(overrides)
        return self.call("POST", "/api/payments/initiate", payload, {"Idempotency-Key": key})

    def test_creates_recomputed_mock_transaction_and_replays_idempotently(self):
        status, first = self.initiate()
        self.assertEqual(status, 201)
        self.assertEqual(first["amount"], 4_000_000)
        self.assertEqual(first["status"], "pending")
        self.assertTrue(first["mock"])

        replay_status, replay = self.initiate()
        self.assertEqual(replay_status, 200)
        self.assertEqual(replay["transaction_id"], first["transaction_id"])
        self.assertEqual(len(api_server.transactions), 1)

    def test_rejects_reused_key_with_changed_payload(self):
        self.assertEqual(self.initiate()[0], 201)
        status, response = self.initiate(items=[{"code": "sadaqa", "amount": 2_500_000}])
        self.assertEqual(status, 409)
        self.assertEqual(response["error"], "idempotency_payload_conflict")

    def test_rejects_unapproved_intent_invalid_amount_and_total(self):
        cases = [
            ({"items": [{"code": "khums", "amount": 100_000}]}, "invalid_intent"),
            ({"items": [{"code": "sadaqa", "amount": 9_999}]}, "invalid_item_amount"),
            ({"items": [{"code": "sadaqa", "amount": 10_001}]}, "invalid_item_amount"),
            ({"items": [{"code": "sadaqa", "amount": 600_000_000}, {"code": "bread", "amount": 600_000_000}]}, "total_amount_exceeded"),
        ]
        for index, (override, expected_error) in enumerate(cases):
            with self.subTest(error=expected_error):
                status, response = self.initiate(key=f"invalid-case-{index:04d}", **override)
                self.assertEqual(status, 422)
                self.assertEqual(response["error"], expected_error)

    def test_validates_province_city_pair_against_local_catalog(self):
        self.assertEqual(self.initiate()[0], 201)
        status, response = self.initiate(key="mismatch-location-key", province_id=106, city_id=1230001001576)
        self.assertEqual(status, 422)
        self.assertEqual(response["error"], "invalid_location")
        status, response = self.initiate(key="incomplete-location-key", province_id=106, city_id=None)
        self.assertEqual(status, 422)
        self.assertEqual(response["error"], "incomplete_location")

    def test_fails_closed_when_location_catalog_is_unavailable(self):
        previous_pairs = api_server.LOCATION_PAIRS
        api_server.LOCATION_PAIRS = None
        try:
            status, response = self.initiate()
            self.assertEqual(status, 503)
            self.assertEqual(response["error"], "location_data_unavailable")
        finally:
            api_server.LOCATION_PAIRS = previous_pairs

    def test_verify_and_status_routes_keep_mock_outcome_explicit(self):
        _, transaction = self.initiate()
        status, result = self.call(
            "POST",
            "/api/payments/verify",
            {"transaction_id": transaction["transaction_id"], "provider_reference": "MOCK-PAID"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(result["status"], "paid")
        status, receipt = self.call("GET", f"/api/payments/status/{transaction['transaction_id']}")
        self.assertEqual(status, 200)
        self.assertEqual(receipt, {"transaction_id": transaction["transaction_id"], "status": "paid"})

    def test_signed_callback_is_one_time_and_never_marks_payment_paid(self):
        _, transaction = self.initiate()
        body = json.dumps({"transaction_id": transaction["transaction_id"]}).encode()
        signature = api_server.signature(body)
        headers = {"Content-Type": "application/json", "X-Callback-Signature": signature}
        request = Request(self.base_url + "/api/payments/callback", data=body, method="POST", headers=headers)
        with urlopen(request, timeout=3) as response:
            self.assertEqual(response.status, 200)
            self.assertEqual(json.loads(response.read())["status"], "pending")

        status, replay = self.call("POST", "/api/payments/callback", {"transaction_id": transaction["transaction_id"]}, {"X-Callback-Signature": "wrong"})
        self.assertEqual(status, 401)
        self.assertEqual(replay["error"], "invalid_callback_signature")
        replay_request = Request(self.base_url + "/api/payments/callback", data=body, method="POST", headers=headers)
        try:
            urlopen(replay_request, timeout=3)
        except HTTPError as error:
            self.assertEqual(error.code, 409)
        self.assertEqual(api_server.transactions[transaction["transaction_id"]]["status"], "pending")


if __name__ == "__main__":
    unittest.main()

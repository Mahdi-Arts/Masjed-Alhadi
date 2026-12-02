"""Provider-neutral local payment adapter. Mock only; no real gateway is enabled."""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

ALLOWED_ORIGIN = os.environ.get("PAYMENT_ALLOWED_ORIGIN", "http://127.0.0.1:4175")
CALLBACK_SECRET = os.environ.get("PAYMENT_CALLBACK_SECRET", "")
# API amounts are Iranian rials; the UI displays toman and multiplies by 10.
MIN_AMOUNT = 10_000
MAX_AMOUNT = 1_000_000_000
VALID_INTENTS = {
    "mosque-current", "mosque-ahlbayt", "khums", "fitr", "radmazalem", "mod-rozeh",
    "sadaqa", "food-package", "medical-aid", "education-aid", "orphans", "marriage-aid",
    "home-support", "employment", "monthly-sadaqa", "bread", "sheep", "aqiqah", "general",
}
OWNER_APPROVAL_REQUIRED = {"khums", "radmazalem", "aqiqah"}
PAYABLE_INTENTS = VALID_INTENTS - OWNER_APPROVAL_REQUIRED
transactions: dict[str, dict[str, Any]] = {}
idempotency: dict[str, dict[str, str]] = {}
lock = threading.Lock()


def load_location_pairs() -> set[tuple[int, int]] | None:
    """Load the local province/city pairs once; fail closed if the catalog is malformed."""
    path = Path(__file__).resolve().parent / "assets" / "locations" / "iran-cities.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        provinces = data["provinces"]
        if not isinstance(provinces, list) or len(provinces) != 31:
            return None
        pairs = {
            (int(province["id"]), int(city["id"]))
            for province in provinces
            for city in province["cities"]
        }
        return pairs if len(pairs) else None
    except (OSError, ValueError, KeyError, TypeError):
        return None


LOCATION_PAIRS = load_location_pairs()


def json_bytes(payload: dict[str, Any]) -> bytes:
    return json.dumps(payload, ensure_ascii=False).encode("utf-8")


def signature(body: bytes) -> str:
    return hmac.new(CALLBACK_SECRET.encode(), body, hashlib.sha256).hexdigest()


class MockProvider:
    def create_payment(self, transaction_id: str) -> dict[str, Any]:
        return {"status": "pending", "mock": True, "payment_url": None}

    def verify(self, transaction_id: str, reference: str) -> str:
        if transaction_id not in transactions:
            return "unknown"
        outcomes = {"MOCK-PAID": "paid", "MOCK-FAILED": "failed", "MOCK-CANCELED": "canceled", "MOCK-TIMEOUT": "unknown"}
        return outcomes.get(reference, "failed")


provider = MockProvider()


class Handler(BaseHTTPRequestHandler):
    server_version = "MasjedAlhadiMock/1.0"

    def log_message(self, *_args: Any) -> None:
        return

    def send_json(self, status: int, payload: dict[str, Any]) -> None:
        data = json_bytes(payload)
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Access-Control-Allow-Origin", ALLOWED_ORIGIN)
        self.send_header("Vary", "Origin")
        self.end_headers()
        self.wfile.write(data)

    def body(self) -> dict[str, Any]:
        size = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(min(size, 16_384))
        return json.loads(raw or b"{}")

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", ALLOWED_ORIGIN)
        self.send_header("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type,Idempotency-Key,X-Callback-Signature")
        self.end_headers()

    def do_GET(self) -> None:
        prefix = "/api/payments/status/"
        if self.path.startswith(prefix):
            transaction_id = self.path[len(prefix):]
            item = transactions.get(transaction_id)
            if not item:
                self.send_json(404, {"status": "unknown"})
                return
            self.send_json(200, {"transaction_id": transaction_id, "status": item["status"]})
            return
        self.send_json(404, {"error": "not_found"})

    def do_POST(self) -> None:
        try:
            if self.path == "/api/payments/initiate":
                self.initiate()
            elif self.path == "/api/payments/verify":
                self.verify()
            elif self.path == "/api/payments/callback":
                self.callback()
            else:
                self.send_json(404, {"error": "not_found"})
        except (ValueError, json.JSONDecodeError):
            self.send_json(400, {"error": "invalid_request"})

    def initiate(self) -> None:
        payload = self.body()
        items = payload.get("items")
        key = self.headers.get("Idempotency-Key", "").strip()
        if not key or not 8 <= len(key) <= 128:
            self.send_json(400, {"error": "idempotency_key_required"})
            return
        if not isinstance(items, list) or not 1 <= len(items) <= len(VALID_INTENTS):
            self.send_json(422, {"error": "invalid_items"})
            return
        normalized_items = []
        seen_codes: set[str] = set()
        for item in items:
            if not isinstance(item, dict):
                self.send_json(422, {"error": "invalid_items"})
                return
            code, amount = item.get("code"), item.get("amount")
            if not isinstance(code, str) or code not in PAYABLE_INTENTS or code in seen_codes:
                self.send_json(422, {"error": "invalid_intent"})
                return
            if isinstance(amount, bool) or not isinstance(amount, int) or amount % 10 or not MIN_AMOUNT <= amount <= MAX_AMOUNT:
                self.send_json(422, {"error": "invalid_item_amount"})
                return
            seen_codes.add(code)
            normalized_items.append({"code": code, "amount": amount})
        amount = sum(item["amount"] for item in normalized_items)
        if amount > MAX_AMOUNT:
            self.send_json(422, {"error": "total_amount_exceeded"})
            return
        if payload.get("currency") != "IRR":
            self.send_json(422, {"error": "unsupported_currency"})
            return
        province_id, city_id = payload.get("province_id"), payload.get("city_id")
        if any(value is not None and (isinstance(value, bool) or not isinstance(value, int)) for value in (province_id, city_id)):
            self.send_json(422, {"error": "invalid_location"})
            return
        if (province_id is None) != (city_id is None):
            self.send_json(422, {"error": "incomplete_location"})
            return
        if province_id is not None:
            if LOCATION_PAIRS is None:
                self.send_json(503, {"error": "location_data_unavailable"})
                return
            if (province_id, city_id) not in LOCATION_PAIRS:
                self.send_json(422, {"error": "invalid_location"})
                return
        normalized = {
            "currency": payload.get("currency"),
            "items": normalized_items,
            "province_id": province_id,
            "city_id": city_id,
        }
        fingerprint = hashlib.sha256(json.dumps(normalized, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        with lock:
            if key in idempotency:
                saved = idempotency[key]
                if saved["fingerprint"] != fingerprint:
                    self.send_json(409, {"error": "idempotency_payload_conflict"})
                    return
                self.send_json(200, transactions[saved["transaction_id"]])
                return
            transaction_id = str(uuid.uuid4())
            transaction = {
                "transaction_id": transaction_id,
                "amount": amount,
                "currency": "IRR",
                "items": normalized_items,
                "province_id": normalized["province_id"],
                "city_id": normalized["city_id"],
                "status": "created",
                "created_at": int(time.time()),
            }
            transaction.update(provider.create_payment(transaction_id))
            transactions[transaction_id] = transaction
            idempotency[key] = {"transaction_id": transaction_id, "fingerprint": fingerprint}
        self.send_json(201, transaction)

    def verify(self) -> None:
        payload = self.body()
        transaction_id = str(payload.get("transaction_id", ""))
        reference = str(payload.get("provider_reference", ""))
        with lock:
            item = transactions.get(transaction_id)
            if not item:
                self.send_json(404, {"status": "unknown"})
                return
            if item["status"] not in {"paid", "failed", "canceled"}:
                item["status"] = provider.verify(transaction_id, reference)
            status = item["status"]
        self.send_json(200, {"transaction_id": transaction_id, "status": status})

    def callback(self) -> None:
        if not CALLBACK_SECRET:
            self.send_json(503, {"error": "callback_secret_not_configured"})
            return
        raw_body = self.rfile.read(min(int(self.headers.get("Content-Length", "0")), 16_384))
        expected = signature(raw_body)
        supplied = self.headers.get("X-Callback-Signature", "")
        if not hmac.compare_digest(expected, supplied):
            self.send_json(401, {"error": "invalid_callback_signature"})
            return
        payload = json.loads(raw_body or b"{}")
        transaction_id = str(payload.get("transaction_id", ""))
        with lock:
            item = transactions.get(transaction_id)
            if not item or item.get("callback_seen"):
                self.send_json(409, {"error": "replay_or_unknown_transaction"})
                return
            item["callback_seen"] = True
            item["status"] = "pending"
        self.send_json(200, {"transaction_id": transaction_id, "status": "pending"})


if __name__ == "__main__":
    port = int(os.environ.get("PAYMENT_API_PORT", "8787"))
    print(f"Mock payment adapter listening on http://127.0.0.1:{port}")
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()

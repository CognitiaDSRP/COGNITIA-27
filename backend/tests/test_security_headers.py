"""Security headers on API responses, and the API docs being off by default."""
import os
import unittest

os.environ.setdefault("DATABASE_URL", "sqlite:///unused-security-test.db")

import asyncio

from app.main import app


def call(path):
    """Run one GET through the ASGI app (no httpx needed); returns (status, headers)."""
    sent = []

    async def receive():
        return {"type": "http.request", "body": b"", "more_body": False}

    async def send(message):
        sent.append(message)

    scope = {"type": "http", "asgi": {"version": "3.0"}, "http_version": "1.1", "method": "GET", "scheme": "https",
             "path": path, "raw_path": path.encode(), "query_string": b"", "root_path": "", "headers": [],
             "client": ("test", 1), "server": ("test", 443)}
    asyncio.run(app(scope, receive, send))
    start = next(m for m in sent if m["type"] == "http.response.start")
    return start["status"], {k.decode().lower(): v.decode() for k, v in start["headers"]}


class SecurityHeadersTest(unittest.TestCase):
    def test_json_responses_carry_security_headers(self):
        status, headers = call("/")
        self.assertEqual(status, 200)
        self.assertEqual(headers["x-content-type-options"], "nosniff")
        self.assertEqual(headers["x-frame-options"], "DENY")
        self.assertIn("max-age=", headers["strict-transport-security"])
        self.assertEqual(headers["content-security-policy"], "default-src 'none'; frame-ancestors 'none'")

    def test_api_docs_are_off_by_default(self):
        for path in ("/docs", "/redoc", "/openapi.json"):
            self.assertEqual(call(path)[0], 404, path)


if __name__ == "__main__":
    unittest.main()

"""Development fixture for the app's synchronous Judge0 requests."""

import json
import os
from argparse import ArgumentParser
from base64 import b64encode
from http.client import HTTPConnection, HTTPException
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4


LANGUAGES = [
    {"id": 54, "name": "C++ (mock)"},
    {"id": 63, "name": "JavaScript (mock)"},
    {"id": 71, "name": "Python (mock)"},
]
LANGUAGE_IDS = {language["id"] for language in LANGUAGES}
PORT = 2358
STATUS_PATH = "/mock/status"
MAX_BODY_BYTES = 1024 * 1024
BASE64_FIELDS = ("stdout", "stderr", "compile_output")
ACCEPTED_STATUS = 3
MOCK_STDOUT = os.environ.get("JUDGE0_MOCK_STDOUT", "Mock output")
VERDICTS = {
    "accepted": (ACCEPTED_STATUS, "Accepted", {"stdout": MOCK_STDOUT, "time": "0.001", "memory": 1024}),
    "wrong_answer": (4, "Wrong Answer", {"stdout": MOCK_STDOUT, "time": "0.001", "memory": 1024}),
    "time_limit_exceeded": (5, "Time Limit Exceeded", {"time": "2.000", "memory": 1024}),
    "compilation_error": (6, "Compilation Error", {"compile_output": "Mock compilation error"}),
    "runtime_error": (11, "Runtime Error (NZEC)", {"stderr": "Mock runtime error"}),
    "internal_error": (13, "Internal Error", {"message": "Mock internal error"}),
}


class JudgeMockHandler(BaseHTTPRequestHandler):
    def reply(self, status, result):
        body = json.dumps(result).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if urlsplit(self.path).path == "/languages":
            self.reply(200, LANGUAGES)
        else:
            self.reply(404, {"error": "Not found"})

    def do_POST(self):
        url = urlsplit(self.path)
        path = url.path
        if path != "/submissions" and not (
            path == STATUS_PATH and self.client_address[0] == "127.0.0.1"
        ):
            self.reply(404, {"error": "Not found"})
            return

        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= MAX_BODY_BYTES:
                raise ValueError
            body = json.loads(self.rfile.read(size))
        except ValueError:
            self.reply(400, {"error": "Invalid JSON submission"})
            return

        if path == STATUS_PATH:
            self.change_status(body)
            return

        if (
            not isinstance(body, dict)
            or not isinstance(body.get("source_code"), str)
            or type(body.get("language_id")) is not int
            or body["language_id"] not in LANGUAGE_IDS
        ):
            self.reply(422, {"error": "Expected source_code and a supported language_id"})
            return

        status_id, description, fields = self.server.verdict
        if parse_qs(url.query).get("base64_encoded") == ["true"]:
            fields = {
                name: b64encode(value.encode("utf-8")).decode("ascii")
                if name in BASE64_FIELDS else value
                for name, value in fields.items()
            }

        expected_output = body.get("expected_output")
        if status_id == ACCEPTED_STATUS and isinstance(expected_output, str):
            # Judge0 uses the same encoding for expected_output and stdout.
            fields = {**fields, "stdout": expected_output}

        self.reply(201, {
            "stdout": None,
            "stderr": None,
            "compile_output": None,
            "message": None,
            "time": None,
            "memory": None,
            "status": {"id": status_id, "description": description},
            "token": str(uuid4()),
            **fields,
        })

    def change_status(self, body):
        status = body.get("status") if isinstance(body, dict) else None
        if not isinstance(status, str) or status not in VERDICTS:
            self.reply(422, {"error": "Expected a supported mock status"})
            return

        self.server.verdict = VERDICTS[status]
        self.reply(200, {"status": status})


def send_status(status):
    connection = HTTPConnection("127.0.0.1", PORT, timeout=5)
    try:
        connection.request(
            "POST", STATUS_PATH, json.dumps({"status": status}),
            {"Content-Type": "application/json"},
        )
        response = connection.getresponse()
        if response.status != 200:
            raise SystemExit(f"The mock Judge0 returned HTTP {response.status} for the status update.")
    except (OSError, HTTPException) as error:
        raise SystemExit(f"Could not update the running mock Judge0 ({error}).") from error
    finally:
        connection.close()

    print(f"Mock Judge0 status is now {status}.")


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--status", choices=VERDICTS, help="Set the verdict on the running mock server.")
    args = parser.parse_args()
    if args.status is not None:
        send_status(args.status)
        return

    status = os.environ.get("JUDGE0_MOCK_STATUS", "accepted")
    if status not in VERDICTS:
        raise SystemExit(f"Unknown JUDGE0_MOCK_STATUS {status!r}. Choose from {', '.join(VERDICTS)}.")

    with ThreadingHTTPServer(("0.0.0.0", PORT), JudgeMockHandler) as server:
        server.verdict = VERDICTS[status]
        server.serve_forever()


if __name__ == "__main__":
    main()

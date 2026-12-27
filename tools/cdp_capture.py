#!/usr/bin/env python3
"""Capture headless screenshots via Chrome DevTools Protocol without external dependencies."""
import subprocess
import urllib.request
import json
import base64
import os
import struct
import socket
import time
from pathlib import Path

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

class SimpleWebSocket:
    def __init__(self, ws_url):
        # ws_url: ws://localhost:9222/devtools/page/...
        url = ws_url.replace("ws://", "")
        host, path = url.split("/", 1)
        host_name, port = host.split(":")
        self.sock = socket.create_connection((host_name, int(port)), timeout=10)
        
        # Handshake
        key = base64.b64encode(os.urandom(16)).decode('ascii')
        req = (
            f"GET /{path} HTTP/1.1\r\n"
            f"Host: {host}\r\n"
            f"Upgrade: websocket\r\n"
            f"Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            f"Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode('utf-8'))
        resp = self.sock.recv(4096).decode('utf-8', errors='ignore')
        if "101 " not in resp:
            raise RuntimeError(f"WS handshake failed: {resp}")

    def send(self, msg: str):
        payload = msg.encode('utf-8')
        length = len(payload)
        frame = bytearray()
        frame.append(0x81)  # FIN + text frame
        if length < 126:
            frame.append(0x80 | length)
        elif length < 65536:
            frame.append(0x80 | 126)
            frame.extend(struct.pack(">H", length))
        else:
            frame.append(0x80 | 127)
            frame.extend(struct.pack(">Q", length))
            
        mask = os.urandom(4)
        frame.extend(mask)
        masked = bytearray(payload[i] ^ mask[i % 4] for i in range(length))
        frame.extend(masked)
        self.sock.sendall(frame)

    def recv(self) -> str:
        # Read header
        data = self.sock.recv(2)
        while len(data) < 2:
            chunk = self.sock.recv(2 - len(data))
            if not chunk: raise EOFError()
            data += chunk
            
        b1, b2 = data[0], data[1]
        length = b2 & 0x7F
        if length == 126:
            data = self.sock.recv(2)
            length = struct.unpack(">H", data)[0]
        elif length == 127:
            data = self.sock.recv(8)
            length = struct.unpack(">Q", data)[0]
            
        is_masked = bool(b2 & 0x80)
        mask = self.sock.recv(4) if is_masked else b""
        
        payload = bytearray()
        while len(payload) < length:
            chunk = self.sock.recv(length - len(payload))
            if not chunk: raise EOFError()
            payload.extend(chunk)
            
        if is_masked:
            payload = bytearray(payload[i] ^ mask[i % 4] for i in range(length))
        return payload.decode('utf-8', errors='ignore')

    def call(self, method, params=None, req_id=1):
        payload = {"id": req_id, "method": method, "params": params or {}}
        self.send(json.dumps(payload))
        while True:
            resp = json.loads(self.recv())
            if resp.get("id") == req_id:
                return resp.get("result", {})

    def close(self):
        try: self.sock.close()
        except: pass

def main():
    print("Testing SimpleWebSocket with Chrome...")
    temp_dir = Path(os.environ.get("TEMP", ".")) / "cdp_chrome_test"
    temp_dir.mkdir(parents=True, exist_ok=True)
    
    cmd = [
        CHROME,
        "--headless=new",
        "--remote-debugging-port=9222",
        f"--user-data-dir={temp_dir}",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-gpu",
        "--no-sandbox",
        "--allow-file-access-from-files",
        "about:blank"
    ]
    proc = subprocess.Popen(cmd)
    try:
        # Wait for port 9222
        time.sleep(1.5)
        pages = json.loads(urllib.request.urlopen("http://localhost:9222/json").read())
        print(f"Connected! Open pages: {len(pages)}")
        ws_url = pages[0]["webSocketDebuggerUrl"]
        ws = SimpleWebSocket(ws_url)
        res = ws.call("Runtime.evaluate", {"expression": "1 + 1"})
        print("Runtime.evaluate result:", res)
        ws.close()
    finally:
        proc.terminate()
        proc.wait()
    print("CDP test succeeded!")

if __name__ == "__main__":
    main()

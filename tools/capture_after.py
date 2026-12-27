#!/usr/bin/env python3
"""Execute full after-capture set using Chrome DevTools Protocol."""
import subprocess
import urllib.request
import json
import base64
import os
import struct
import socket
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
GEOM_JS = (ROOT / 'tools/geom.js').read_text(encoding='utf-8')
STAGE_JS = r"""
(() => {
  const v = document.getElementById('viewport');
  const m = document.getElementById('viewer');
  for (const n of [document.querySelector('header.topbar'), document.getElementById('screenNav'), document.getElementById('tools'), document.getElementById('fix37Controls'), document.querySelector('.statusline')]) if (n) n.style.setProperty('display','none','important');
  document.documentElement.style.setProperty('overflow','hidden','important');
  document.body.style.setProperty('margin','0','important');
  document.body.style.setProperty('background','#000','important');
  if (m) { m.style.setProperty('border','0','important'); m.style.setProperty('margin','0','important'); m.style.setProperty('padding','0','important'); m.style.setProperty('position','fixed','important'); m.style.setProperty('inset','0','important'); m.style.setProperty('box-shadow','none','important'); m.style.setProperty('border-radius','0','important'); m.style.setProperty('max-width','none','important'); m.style.setProperty('width','100vw','important'); m.style.setProperty('height','100vh','important');}
  v.style.setProperty('position','absolute','important'); v.style.setProperty('left','50%','important'); v.style.setProperty('top','0','important');
  v.style.setProperty('transform','translateX(-50%)','important');
  v.style.setProperty('width','min(100vw, 177.777vh)','important'); v.style.setProperty('height','100vh','important'); v.style.setProperty('max-height','none','important'); v.style.setProperty('aspect-ratio','auto','important');
  window.dispatchEvent(new Event('resize'));
})()
"""

class SimpleWebSocket:
    def __init__(self, ws_url):
        url = ws_url.replace("ws://", "")
        host, path = url.split("/", 1)
        host_name, port = host.split(":")
        self.sock = socket.create_connection((host_name, int(port)), timeout=20)
        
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
        frame.append(0x81)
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
        data = self.sock.recv(2)
        while len(data) < 2:
            chunk = self.sock.recv(2 - len(data))
            if not chunk: raise EOFError()
            data += chunk
            
        b1, b2 = data[0], data[1]
        length = b2 & 0x7F
        if length == 126:
            data = self.sock.recv(2)
            while len(data) < 2:
                data += self.sock.recv(2 - len(data))
            length = struct.unpack(">H", data)[0]
        elif length == 127:
            data = self.sock.recv(8)
            while len(data) < 8:
                data += self.sock.recv(8 - len(data))
            length = struct.unpack(">Q", data)[0]
            
        is_masked = bool(b2 & 0x80)
        mask = bytearray()
        if is_masked:
            while len(mask) < 4:
                mask.extend(self.sock.recv(4 - len(mask)))
        
        payload = bytearray()
        while len(payload) < length:
            chunk = self.sock.recv(min(length - len(payload), 65536))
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
                if "error" in resp:
                    raise RuntimeError(f"CDP error: {resp['error']}")
                return resp.get("result", {})

    def close(self):
        try: self.sock.close()
        except: pass

def capture_one(ws, url, out_png, geom_json, w, h):
    print(f"Capturing {out_png.name} ({w}x{h})...")
    # Set viewport
    ws.call("Emulation.setDeviceMetricsOverride", {
        "width": w,
        "height": h,
        "deviceScaleFactor": 1,
        "mobile": False
    }, req_id=10)
    
    # Navigate
    ws.call("Page.navigate", {"url": url}, req_id=11)
    # Wait 4.5s for render/decodes
    time.sleep(4.5)
    
    # Apply full-screen layout
    ws.call("Runtime.evaluate", {"expression": STAGE_JS}, req_id=12)
    time.sleep(1.5)
    
    # Move mouse to (2, 2)
    ws.call("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": 2, "y": 2}, req_id=13)
    time.sleep(0.4)
    
    # Capture geometry dump
    if geom_json:
        res = ws.call("Runtime.evaluate", {
            "expression": f"({GEOM_JS})()",
            "returnByValue": True
        }, req_id=14)
        geom_val = res.get("result", {}).get("value", {})
        with open(geom_json, "w", encoding="utf-8") as f:
            json.dump(geom_val, f, indent=1)
            
    # Screenshot
    res = ws.call("Page.captureScreenshot", {"format": "png"}, req_id=15)
    data = base64.b64decode(res["data"])
    out_png.write_bytes(data)
    print(f"  Saved {out_png.name} ({len(data)} bytes)")

def main():
    out_dir = ROOT / "after"
    out_dir.mkdir(parents=True, exist_ok=True)
    
    temp_dir = Path(os.environ.get("TEMP", ".")) / "cdp_chrome_capture"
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
        "--force-color-profile=srgb",
        "--hide-scrollbars",
        "about:blank"
    ]
    proc = subprocess.Popen(cmd)
    try:
        time.sleep(2)
        pages = json.loads(urllib.request.urlopen("http://localhost:9222/json").read())
        ws_url = pages[0]["webSocketDebuggerUrl"]
        ws = SimpleWebSocket(ws_url)
        
        # Enable needed domains
        ws.call("Page.enable", {}, req_id=1)
        ws.call("Runtime.enable", {}, req_id=2)
        
        base_url = (ROOT / 'PC-Preview').as_uri() + "/"
        jobs = [
            ("Ouroboros_Silver_Fix62_PC_Preview.html?scene=inventory", "silver_inventory", [
                (1280, 720), (1920, 1080), (2560, 1440), (3440, 1440)
            ]),
            ("Ouroboros_Crimson_Fix62_PC_Preview.html?scene=inventory", "crimson_inventory", [
                (1920, 1080)
            ])
        ]
        
        for page_name, label, sizes in jobs:
            full_url = base_url + page_name
            for (w, h) in sizes:
                png_path = out_dir / f"after_{label}_{w}x{h}.png"
                geom_path = out_dir / f"after_{label}_{w}x{h}.geom.json"
                capture_one(ws, full_url, png_path, geom_path, w, h)
                
        ws.close()
    finally:
        proc.terminate()
        proc.wait()
        
    print("ALL AFTER CAPTURES COMPLETED SUCCESSFULLY!")

if __name__ == "__main__":
    main()

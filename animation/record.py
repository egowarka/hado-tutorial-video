"""Deterministic frame capture of animation/anim.html via window.seek(t).
Usage:
  python record.py stills OUTDIR t1 t2 ...   -> PNG stills at given times
  python record.py video OUT.mp4 [fps]       -> full silent video (H.264, yuv420p)
  python record.py frames OUTDIR START END [fps] -> PNG frames START..END-1
  python record.py sfx OUT.json              -> dump the SFX timeline defined in the page
"""
import sys, json, subprocess, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
URL = (ROOT / "anim.html").as_uri()
FFMPEG = "ffmpeg"
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


def open_page(p):
    b = p.chromium.launch(executable_path=CHROME, headless=True,
                          args=["--force-device-scale-factor=1", "--hide-scrollbars", "--disable-gpu"])
    pg = b.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
    pg.on("console", lambda m: print("console:", m.text) if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: print("PAGE ERROR:", e))
    pg.goto(URL)
    pg.wait_for_function("window.__ready===true", timeout=30000)
    return b, pg


def main():
    mode = sys.argv[1]
    with sync_playwright() as p:
        b, pg = open_page(p)
        if mode == "stills":
            out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
            for ts in sys.argv[3:]:
                pg.evaluate(f"seek({float(ts)})")
                pg.screenshot(path=str(out / f"t{float(ts):06.2f}.png"))
        elif mode == "frames":   # frames OUTDIR START END fps -> f%05d.png (global frame index)
            out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
            fa, fb, fps = int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]) if len(sys.argv) > 5 else 30
            for i in range(fa, fb):
                pg.evaluate(f"seek({i / fps})")
                pg.screenshot(path=str(out / f"f{i:05d}.png"))
        elif mode == "sfx":
            pathlib.Path(sys.argv[2]).write_text(json.dumps(pg.evaluate("[window.SFX, window.TOTAL]")), encoding="utf-8")
        elif mode == "video":
            fps = int(sys.argv[3]) if len(sys.argv) > 3 else 30
            total = pg.evaluate("window.TOTAL")
            n = int(round(total * fps))
            cmd = [FFMPEG, "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(fps), "-c:v", "png", "-i", "-",
                   "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-r", str(fps), sys.argv[2]]
            ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
            for i in range(n):
                pg.evaluate(f"seek({i / fps})")
                ff.stdin.write(pg.screenshot(type="png"))
                if i % 150 == 0:
                    print(f"frame {i}/{n}", flush=True)
            ff.stdin.close(); ff.wait()
            print("done", n, "frames")
        b.close()


if __name__ == "__main__":
    main()

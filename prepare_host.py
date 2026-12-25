"""Optional static hosting preparation. Only the public client configuration is emitted."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil

ROOT = Path(__file__).resolve().parent
PROJECT = "https://flflubmuzkotgdfjpved.supabase.co"

def main():
    parser = argparse.ArgumentParser(description="Create a static upload folder for FasalMitra")
    parser.add_argument("--shared", action="store_true", help="Include Supabase public client configuration")
    shared = parser.parse_args().shared
    output = ROOT / ("public-shared" if shared else "public-demo")
    if shared:
        url = os.environ.get("SUPABASE_URL", PROJECT).rstrip("/")
        key = os.environ.get("SUPABASE_PUBLISHABLE_KEY", "")
        if url != PROJECT or not re.fullmatch(r"sb_publishable_[A-Za-z0-9_-]{10,}", key):
            parser.error("Provide the approved project URL and a publishable client value in hosting settings.")
    output.mkdir(exist_ok=True)
    allowed = {"index.html"} | ({"config.json"} if shared else set())
    if output.is_symlink() or any(p.name not in allowed or p.is_symlink() for p in output.iterdir()):
        parser.error("Use a clean output directory without extra files or symlinks.")
    shutil.copyfile(ROOT / "index.html", output / "index.html")
    if shared:
        config = {"url": url, "publishableKey": key}
        (output / "config.json").write_text(json.dumps(config), encoding="utf-8")
    print("Static folder prepared locally:", output.name)

if __name__ == "__main__":
    main()

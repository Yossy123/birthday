from pathlib import Path

html = Path("index.html").read_text(encoding="utf-8")

assert "https://fonts.googleapis.com/css2?family=Fredoka" in html
assert "https://cdn.jsdelivr.net/npm/canvas-confetti" in html

#!/usr/bin/env python3
"""Bouwt index.html: zet src/Simulator112.jsx inline in één zelfstandige HTML-pagina."""
from pathlib import Path

root = Path(__file__).parent
jsx = (root / "src" / "Simulator112.jsx").read_text(encoding="utf-8")
stem = (root / "src" / "stem.json").read_text(encoding="utf-8")
jsx = "const STEM = " + stem.strip() + ";\n" + jsx
shell = (root / "src" / "shell.html").read_text(encoding="utf-8")
(root / "index.html").write_text(shell.replace("/*__APP__*/", jsx), encoding="utf-8")
print("index.html gebouwd")

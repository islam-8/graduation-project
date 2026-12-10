"""Static checks: missing local files (site and READMEs) and committed secrets."""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSET_RE = re.compile(r"""(?:src|href|poster)=["'](?!https?:|mailto:|tel:|data:|//|\#)([^"'#?]+)["'?#]""")
MD_LINK_RE = re.compile(r"\]\((?!https?:|mailto:|#)([^)#\s]+)")
SECRET_RES = {
    "Telegram bot token": re.compile(r"\b\d{8,10}:[A-Za-z0-9_-]{35}\b"),
    "GitHub token": re.compile(r"\b(?:ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,})\b"),
    "Private key": re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
}


def main() -> int:
    problems: list[str] = []
    for page in ROOT.glob("*.html"):
        for target in ASSET_RE.findall(page.read_text(encoding="utf-8")):
            if not (page.parent / target).exists():
                problems.append(f"{page.name}: missing file {target}")
    for doc in [ROOT / "README.md", *ROOT.glob("*/README.md")]:
        text = doc.read_text(encoding="utf-8")
        for target in MD_LINK_RE.findall(text) + ASSET_RE.findall(text):
            if not (doc.parent / target).exists():
                problems.append(f"{doc.relative_to(ROOT)}: missing file {target}")
    for path in ROOT.rglob("*"):
        if ".git" in path.parts or path.suffix not in {".js", ".html", ".css", ".toml", ".md", ".json", ".yml"}:
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        for label, pattern in SECRET_RES.items():
            if pattern.search(text):
                problems.append(f"{path.relative_to(ROOT)}: looks like a {label}")
    for problem in problems:
        print(problem)
    print(f"{len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())

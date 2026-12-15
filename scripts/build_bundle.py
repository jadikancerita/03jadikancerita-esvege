import argparse
import pathlib
import subprocess

EXTS = {".html", ".css", ".js", ".mjs", ".cjs", ".ts", ".json", ".py", ".sh", ".yml", ".yaml", ".toml", ".md"}
SKIP = {"REPO_BUNDLE.md", "runner.sh", "package-lock.json"}

def git_out(args):
    r = subprocess.run(["git", *args], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else ""

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--output", default="REPO_BUNDLE.md")
    out_path = pathlib.Path(ap.parse_args().output)
    raw_files = git_out(["ls-files", "--cached", "--others", "--exclude-standard"]).splitlines()
    files = sorted({f for f in raw_files if f and f not in SKIP and pathlib.Path(f).suffix.lower() in EXTS and pathlib.Path(f).is_file()})
    sha = git_out(["rev-parse", "--short", "HEAD"]) or "uncommitted"
    lines = [f"# REPO_BUNDLE — 03jadikancerita-esvege (`{sha}`)", "", f"Total berkas terbundel: **{len(files)}**", "", "## Daftar Berkas", ""]
    lines.extend(f"- `{f}`" for f in files)
    lines.append("")
    for f in files:
        p = pathlib.Path(f)
        if p.stat().st_size > 120_000:
            continue
        lang = p.suffix.lstrip(".")
        body = p.read_text(encoding="utf-8", errors="replace").rstrip()
        lines.extend([f"## 03jadikancerita-esvege/{f}", "", f"~~~~{lang}", body, "~~~~", ""])
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text("\n".join(lines), encoding="utf-8")
    print(f"[OK] Bundel ditulis ke {out_path} ({len(files)} berkas)")

if __name__ == "__main__":
    main()

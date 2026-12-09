#!/usr/bin/env python3
"""Local dashboard for discovering child websites that contain index.html."""

from __future__ import annotations

import argparse
import html
import os
import re
import threading
import webbrowser
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, urlsplit

SKIP_DIRS = {
    ".git", ".svn", ".hg", ".venv", "venv", "env", "node_modules",
    "__pycache__", ".next", ".nuxt", ".cache", ".idea", ".vscode",
}


class _TitleParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.in_title = False
        self.parts: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        if tag.lower() == "title":
            self.in_title = True

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() == "title":
            self.in_title = False

    def handle_data(self, data: str) -> None:
        if self.in_title:
            self.parts.append(data)


def read_page_title(index_file: Path) -> str:
    try:
        source = index_file.read_text(encoding="utf-8", errors="replace")[:200_000]
        parser = _TitleParser()
        parser.feed(source)
        title = re.sub(r"\s+", " ", " ".join(parser.parts)).strip()
        return title[:100]
    except (OSError, UnicodeError):
        return ""


def discover_sites(root: Path) -> list[dict[str, str]]:
    """Find each non-root directory containing a regular index.html file."""
    sites: list[dict[str, str]] = []

    for current, dirs, files in os.walk(root, topdown=True, followlinks=False):
        current_path = Path(current)
        dirs[:] = sorted(
            d for d in dirs
            if d not in SKIP_DIRS
            and not d.startswith(".")
            and not (current_path / d).is_symlink()
        )

        if "index.html" not in files:
            continue

        index_file = current_path / "index.html"
        if index_file.is_symlink() or not index_file.is_file():
            continue

        try:
            relative = current_path.relative_to(root)
        except ValueError:
            continue

        # The dashboard owns the root URL, so only list child websites.
        if relative == Path("."):
            continue

        rel_posix = relative.as_posix()
        folder_name = current_path.name
        title = read_page_title(index_file) or folder_name
        sites.append({
            "title": title,
            "folder": folder_name,
            "path": rel_posix,
            "url": "/" + quote(rel_posix, safe="/") + "/",
        })

    sites.sort(key=lambda item: (item["path"].casefold(), item["title"].casefold()))
    return sites


def render_dashboard(root: Path) -> bytes:
    sites = discover_sites(root)
    cards: list[str] = []

    for site in sites:
        title = html.escape(site["title"])
        folder = html.escape(site["folder"])
        rel_path = html.escape(site["path"])
        search_text = html.escape((site["title"] + " " + site["path"]).casefold(), quote=True)
        url = html.escape(site["url"], quote=True)
        cards.append(f"""
          <a class="site-card" href="{url}" target="_blank" rel="noopener noreferrer"
             data-search="{search_text}">
            <span class="site-icon" aria-hidden="true">&lt;/&gt;</span>
            <span class="site-copy">
              <strong>{title}</strong>
              <small>{rel_path}</small>
            </span>
            <span class="open-icon" aria-hidden="true">↗</span>
          </a>""")

    cards_html = "\n".join(cards)
    count = len(sites)
    empty_html = "" if count else """
      <div class="empty-state">
        <div class="empty-icon">⌕</div>
        <h2>Chưa tìm thấy website con</h2>
        <p>Hãy đặt các thư mục website cạnh file <code>launcher.py</code>.
           Mỗi website cần có file <code>index.html</code>.</p>
      </div>"""

    page = f"""<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#101522">
  <title>Website Hub</title>
  <style>
    :root {{ color-scheme: dark; --bg:#0b1020; --panel:#121a2b; --panel2:#182338;
      --line:#29364d; --text:#edf2ff; --muted:#96a4bd; --accent:#85a7ff; }}
    * {{ box-sizing:border-box; }}
    body {{ margin:0; min-height:100vh; color:var(--text);
      background:radial-gradient(ellipse at 15% 0%, #1a2b50 0, transparent 42%), var(--bg);
      font:15px/1.5 Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }}
    .shell {{ width:min(1100px, calc(100% - 40px)); margin:0 auto; padding:64px 0 48px; }}
    .eyebrow {{ color:var(--accent); font-size:12px; font-weight:750; letter-spacing:.16em; text-transform:uppercase; }}
    h1 {{ margin:10px 0 8px; font-size:clamp(34px, 6vw, 54px); line-height:1.05; letter-spacing:-.045em; }}
    .intro {{ margin:0; max-width:650px; color:var(--muted); font-size:16px; }}
    .toolbar {{ display:flex; gap:12px; align-items:center; margin:30px 0 18px; }}
    .search-wrap {{ position:relative; flex:1; }}
    .search-wrap span {{ position:absolute; left:15px; top:11px; color:var(--muted); font-size:19px; }}
    input {{ width:100%; height:46px; padding:0 16px 0 43px; color:var(--text);
      background:var(--panel); border:1px solid var(--line); border-radius:12px; outline:none; font:inherit; }}
    input:focus {{ border-color:var(--accent); box-shadow:0 0 0 3px #85a7ff22; }}
    button {{ height:46px; padding:0 16px; color:var(--text); background:var(--panel2);
      border:1px solid var(--line); border-radius:12px; font:inherit; cursor:pointer; }}
    button:hover {{ border-color:var(--accent); }}
    .meta {{ display:flex; justify-content:space-between; gap:12px; margin:0 2px 13px;
      color:var(--muted); font-size:13px; }}
    .meta strong {{ color:var(--text); font-variant-numeric:tabular-nums; }}
    .grid {{ display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 290px), 1fr)); gap:12px; }}
    .site-card {{ min-width:0; display:flex; align-items:center; gap:13px; padding:15px;
      color:inherit; text-decoration:none; background:linear-gradient(145deg, #151f32, #111827);
      border:1px solid var(--line); border-radius:15px; transition:transform .15s ease, border-color .15s ease, background .15s ease; }}
    .site-card:hover {{ transform:translateY(-2px); border-color:#718fce; background:var(--panel2); }}
    .site-icon {{ width:42px; height:42px; flex:0 0 42px; display:grid; place-items:center;
      color:#b8cbff; background:#26385c; border-radius:12px; font:700 14px ui-monospace, monospace; }}
    .site-copy {{ min-width:0; flex:1; display:flex; flex-direction:column; gap:3px; }}
    .site-copy strong {{ overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:14px; }}
    .site-copy small {{ overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--muted); font-size:12px; }}
    .open-icon {{ color:var(--muted); font-size:18px; }}
    .empty-state {{ margin-top:18px; padding:54px 20px; text-align:center; border:1px dashed var(--line); border-radius:16px; color:var(--muted); }}
    .empty-state h2 {{ margin:10px 0 5px; color:var(--text); font-size:19px; }}
    .empty-state p {{ margin:0; }}
    .empty-icon {{ font-size:36px; }}
    code {{ color:#c5d4ff; background:#26324a; padding:2px 6px; border-radius:5px; }}
    #no-results {{ display:none; padding:35px 12px; text-align:center; color:var(--muted); }}
    footer {{ margin-top:38px; color:#75839b; font-size:12px; text-align:center; }}
    @media (max-width:600px) {{ .shell {{ width:min(100% - 28px, 1100px); padding-top:42px; }} .toolbar {{ align-items:stretch; }} button {{ padding:0 12px; }} }}
  </style>
</head>
<body>
  <main class="shell">
    <div class="eyebrow">LOCAL DASHBOARD</div>
    <h1>Website Hub<span style="color:var(--accent)">.</span></h1>
    <p class="intro">Tất cả website con của bạn, tập trung tại một nơi. Chọn một website để mở trong tab mới.</p>
    <div class="toolbar">
      <label class="search-wrap">
        <span aria-hidden="true">⌕</span>
        <input id="search" type="search" placeholder="Tìm theo tên website hoặc thư mục…" autocomplete="off" aria-label="Tìm website">
      </label>
      <button type="button" onclick="location.reload()" title="Quét lại các thư mục">↻ Làm mới</button>
    </div>
    <div class="meta"><span><strong id="visible-count">{count}</strong> / {count} website</span><span>Tự nhận diện từ file index.html</span></div>
    <section class="grid" id="site-grid" aria-label="Danh sách website">
      {cards_html}
    </section>
    <div id="no-results">Không tìm thấy website phù hợp.</div>
    {empty_html}
    <footer>Website Hub · Chỉ truy cập trên máy này · Dữ liệu được quét lại khi tải trang</footer>
  </main>
  <script>
    const search = document.getElementById('search');
    const cards = [...document.querySelectorAll('.site-card')];
    const count = document.getElementById('visible-count');
    const noResults = document.getElementById('no-results');
    search.addEventListener('input', () => {{
      const query = search.value.trim().toLocaleLowerCase();
      let visible = 0;
      for (const card of cards) {{
        const show = card.dataset.search.includes(query);
        card.hidden = !show;
        if (show) visible++;
      }}
      count.textContent = visible;
      noResults.style.display = visible === 0 && cards.length > 0 ? 'block' : 'none';
    }});
  </script>
</body>
</html>"""
    return page.encode("utf-8")


class HubHandler(SimpleHTTPRequestHandler):
    server_version = "WebsiteHub/1.0"

    def __init__(self, *args, directory: str | None = None, **kwargs) -> None:
        super().__init__(*args, directory=directory, **kwargs)

    def _serve_dashboard(self, head_only: bool = False) -> None:
        body = render_dashboard(ROOT)
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if not head_only:
            self.wfile.write(body)

    def do_GET(self) -> None:
        request_path = urlsplit(self.path).path
        if request_path in ("/", "/index.html"):
            self._serve_dashboard()
        else:
            super().do_GET()

    def do_HEAD(self) -> None:
        request_path = urlsplit(self.path).path
        if request_path in ("/", "/index.html"):
            self._serve_dashboard(head_only=True)
        else:
            super().do_HEAD()

    def log_message(self, fmt: str, *args) -> None:
        # Keep the console readable while still showing requests.
        super().log_message(fmt, *args)


ROOT = Path(__file__).resolve().parent


def main() -> None:
    global ROOT
    parser = argparse.ArgumentParser(description="Dashboard for local websites containing index.html")
    parser.add_argument("--root", type=Path, default=ROOT,
                        help="Thư mục cha cần quét (mặc định: thư mục chứa launcher.py)")
    parser.add_argument("--port", type=int, default=8765, help="Cổng local (mặc định: 8765)")
    parser.add_argument("--no-browser", action="store_true", help="Không tự mở trình duyệt")
    args = parser.parse_args()

    root = args.root.expanduser().resolve()
    if not root.is_dir():
        parser.error(f"Không tìm thấy thư mục: {root}")
    if not (1 <= args.port <= 65535):
        parser.error("--port phải nằm trong khoảng 1–65535")

    ROOT = root

    handler = lambda *a, **kw: HubHandler(*a, directory=str(root), **kw)
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    except OSError as exc:
        parser.error(f"Không thể mở cổng {args.port}: {exc}")

    url = f"http://127.0.0.1:{args.port}/"
    print(f"Website Hub đang chạy: {url}")
    print(f"Đang quét thư mục: {root}")
    print("Nhấn Ctrl+C để dừng server.")

    if not args.no_browser:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nĐã dừng Website Hub.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()

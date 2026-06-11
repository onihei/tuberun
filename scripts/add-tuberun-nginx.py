#!/usr/bin/env python3
"""susipero の /etc/nginx/nginx.conf に tuberun の location 群を挿入する。

kaeru 等と同じ方式:
  /tuberun/api/* -> 127.0.0.1:10160 へ rewrite プロキシ
  /tuberun/      -> packages/web/dist の静的配信（SPAフォールバック）
ルート proxy の `location / {` の直前に挿入する。冪等。
"""

import sys

CONF = "/etc/nginx/nginx.conf"

BLOCK = """\
location = /tuberun {
    return 301 /tuberun/;
}

location ^~ /tuberun/api/ {
    rewrite ^/tuberun(/api/.*)$ $1 break;
    proxy_pass http://127.0.0.1:10160;
}

location ^~ /tuberun/assets/ {
    alias /home/onihei/workspace/tuberun/packages/web/dist/assets/;
    add_header Cache-Control "public, max-age=31536000, immutable";
}

location ^~ /tuberun/ {
    alias /home/onihei/workspace/tuberun/packages/web/dist/;
    index index.html;
    try_files $uri $uri/ /tuberun/index.html;
    add_header Cache-Control "no-cache, no-store, must-revalidate";
}

"""

MARKER = "        location / {"


def main() -> int:
    with open(CONF, encoding="utf-8") as f:
        src = f.read()
    if "/tuberun/" in src:
        print("tuberun block already present; nothing to do")
        return 0
    if MARKER not in src:
        print(f"marker not found: {MARKER!r}", file=sys.stderr)
        return 1
    i = src.index(MARKER)
    out = src[:i] + BLOCK + src[i:]
    with open("/tmp/nginx.conf.tuberun", "w", encoding="utf-8") as f:
        f.write(out)
    print("wrote /tmp/nginx.conf.tuberun")
    return 0


if __name__ == "__main__":
    sys.exit(main())

import { NextRequest, NextResponse } from "next/server";

// Simple private IP check to protect against local network scanning
function isPrivateHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "::1" ||
    lower === "0.0.0.0"
  ) {
    return true;
  }
  // 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 169.254.0.0/16
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|169\.254\.)/.test(lower)) {
    return true;
  }
  return false;
}

export async function GET(req: NextRequest) {
  const urlParam = req.nextUrl.searchParams.get("url");

  if (!urlParam) {
    return new NextResponse(
      `<!DOCTYPE html><html><body style="font-family:sans-serif;background:#0c1220;color:#f8f4ec;padding:2rem;">
        <h2>Oracle Browser Proxy</h2>
        <p>No URL provided. Use <code>?url=https://example.com</code></p>
      </body></html>`,
      { status: 400, headers: { "Content-Type": "text/html" } }
    );
  }

  // Gracefully handle internal temple:// protocol calls or YouTube requests if ever passed to proxy
  if (urlParam.includes("temple://") || urlParam.toLowerCase().includes("youtube") || urlParam.toLowerCase().includes("youtu.be")) {
    if (urlParam.toLowerCase().includes("youtube") || urlParam.toLowerCase().includes("youtu.be")) {
      // Extract video ID or default to curated stream
      let vid = "jfKfPfyJRdk";
      try {
        const match = urlParam.match(/(?:v=|youtu\.be\/|embed\/)([^&?/\s]{11})/);
        if (match && match[1]) {
          vid = match[1];
        }
      } catch {}
      return NextResponse.redirect(`https://www.youtube-nocookie.com/embed/${vid}?autoplay=1`);
    }
    return new NextResponse(
      `<!DOCTYPE html><html><body style="font-family:sans-serif;background:#ecdcbc;color:#2e2515;padding:2rem;">
        <h2>Temple Internal Protocol</h2>
        <p>Internal scheme <code>${urlParam}</code> handled natively by Temple OS.</p>
      </body></html>`,
      { status: 200, headers: { "Content-Type": "text/html" } }
    );
  }

  let parsedUrl: URL;
  try {
    const rawUrl = urlParam.startsWith("http://") || urlParam.startsWith("https://")
      ? urlParam
      : `https://${urlParam}`;
    parsedUrl = new URL(rawUrl);
  } catch {
    return new NextResponse(
      `<!DOCTYPE html><html><body style="font-family:sans-serif;background:#0c1220;color:#f8f4ec;padding:2rem;">
        <h2>Invalid Target URL</h2>
        <p>Could not parse the URL: <code>${urlParam}</code></p>
      </body></html>`,
      { status: 400, headers: { "Content-Type": "text/html" } }
    );
  }

  // If a YouTube video is requested via proxy, redirect directly to official embed
  if (parsedUrl.hostname.includes("youtube.com") || parsedUrl.hostname.includes("youtu.be")) {
    const vid = parsedUrl.searchParams.get("v") || parsedUrl.pathname.split("/").pop() || "jfKfPfyJRdk";
    const cleanVid = vid.length === 11 ? vid : "jfKfPfyJRdk";
    return NextResponse.redirect(`https://www.youtube-nocookie.com/embed/${cleanVid}?autoplay=1`);
  }

  if (isPrivateHost(parsedUrl.hostname)) {
    return new NextResponse(
      `<!DOCTYPE html><html><body style="font-family:sans-serif;background:#0c1220;color:#f8f4ec;padding:2rem;">
        <h2>Access Restricted</h2>
        <p>Navigation to internal or loopback addresses is blocked by security policy.</p>
      </body></html>`,
      { status: 403, headers: { "Content-Type": "text/html" } }
    );
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const targetUrlString = parsedUrl.toString();
    const response = await fetch(targetUrlString, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36 (TempleOS/1.0)",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Cache-Control": "no-cache",
      },
      redirect: "follow",
    });

    clearTimeout(timeout);

    const contentType = response.headers.get("content-type") || "text/html";

    // Cleaned response headers: strip all frame-busting, encoding & ancestor restrictions
    const cleanedHeaders = new Headers();
    response.headers.forEach((val, key) => {
      const lk = key.toLowerCase();
      if (
        lk === "x-frame-options" ||
        lk === "content-security-policy" ||
        lk === "content-security-policy-report-only" ||
        lk === "cross-origin-opener-policy" ||
        lk === "cross-origin-embedder-policy" ||
        lk === "cross-origin-resource-policy" ||
        lk === "x-content-type-options" ||
        lk === "content-encoding" ||
        lk === "content-length" ||
        lk === "transfer-encoding"
      ) {
        return;
      }
      cleanedHeaders.set(key, val);
    });
    cleanedHeaders.set("Access-Control-Allow-Origin", "*");

    // If it's HTML, inject base tag, neutralizer for frame-busters, and link interceptor
    if (contentType.includes("text/html")) {
      let html = await response.text();

      // Ensure base tag is present for relative assets
      const baseTag = `<base href="${targetUrlString}">`;
      const neutralizer = `
        <script>
          try {
            // Neutralize client-side frame buster scripts
            Object.defineProperty(window, 'top', { get: function() { return window; } });
            Object.defineProperty(window, 'parent', { get: function() { return window; } });
          } catch(e) {}
        </script>
      `;
      const darkScrollbars = `
        <style>
          ::-webkit-scrollbar { width: 6px; height: 6px; }
          ::-webkit-scrollbar-track { background: #080c16; }
          ::-webkit-scrollbar-thumb { background: rgba(255, 210, 125, 0.35); border-radius: 3px; }
          ::-webkit-scrollbar-thumb:hover { background: rgba(255, 210, 125, 0.65); }
        </style>
      `;
      const interceptScript = `
        <script>
          (function() {
            document.addEventListener('click', function(e) {
              var a = e.target.closest('a');
              if (a && a.href) {
                var target = a.getAttribute('target');
                if (target === '_blank') return;
                try {
                  var urlObj = new URL(a.href, document.baseURI);
                  if (urlObj.protocol === 'http:' || urlObj.protocol === 'https:') {
                    e.preventDefault();
                    window.location.href = '/api/browser/proxy?url=' + encodeURIComponent(urlObj.href);
                  }
                } catch(err) {}
              }
            }, true);
          })();
        </script>
      `;

      if (/<head[^>]*>/i.test(html)) {
        html = html.replace(/<head[^>]*>/i, `$&${baseTag}${neutralizer}${darkScrollbars}${interceptScript}`);
      } else {
        html = `${baseTag}${neutralizer}${darkScrollbars}${interceptScript}${html}`;
      }

      return new NextResponse(html, {
        status: response.status,
        headers: cleanedHeaders,
      });
    }

    // For non-HTML (images, JSON, styles, fonts), pass through
    const buffer = await response.arrayBuffer();
    return new NextResponse(buffer, {
      status: response.status,
      headers: cleanedHeaders,
    });
  } catch (error: unknown) {
    const errorMsg = error instanceof Error ? error.message : "Network error";
    return new NextResponse(
      `<!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Navigation Error</title>
        <style>
          body {
            background-color: #0c1220;
            color: #f8f4ec;
            font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            padding: 20px;
          }
          .card {
            background: rgba(16, 24, 42, 0.8);
            border: 1px solid rgba(255, 210, 125, 0.3);
            border-radius: 16px;
            padding: 32px;
            max-width: 520px;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0,0,0,0.5);
          }
          h2 { color: #ffd27d; margin-top: 0; font-size: 1.25rem; text-transform: uppercase; letter-spacing: 0.1em; }
          p { color: rgba(248, 244, 236, 0.8); font-size: 0.9rem; line-height: 1.5; }
          .code { font-family: monospace; background: rgba(0,0,0,0.4); padding: 4px 8px; border-radius: 6px; color: #f87171; font-size: 0.8rem; word-break: break-all; }
          .btn {
            display: inline-block;
            margin-top: 20px;
            padding: 10px 20px;
            background: rgba(255, 210, 125, 0.2);
            border: 1px solid rgba(255, 210, 125, 0.5);
            border-radius: 9999px;
            color: #ffd27d;
            text-decoration: none;
            font-weight: 500;
            font-size: 0.85rem;
            cursor: pointer;
            transition: all 0.2s;
          }
          .btn:hover {
            background: rgba(255, 210, 125, 0.35);
          }
        </style>
      </head>
      <body>
        <div class="card">
          <h2>Proxy Dispatch Failed</h2>
          <p>Could not fetch the requested page through the CyberNet proxy.</p>
          <div class="code">${errorMsg}</div>
          <br>
          <a class="btn" href="${parsedUrl.toString()}" target="_blank" rel="noopener noreferrer">
            Open Directly in New Tab ↗
          </a>
        </div>
      </body>
      </html>`,
      { status: 502, headers: { "Content-Type": "text/html" } }
    );
  }
}

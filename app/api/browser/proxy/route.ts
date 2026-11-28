import { NextRequest, NextResponse } from "next/server";
import { cyberShield } from "@/lib/security/firewall";

export async function GET(req: NextRequest) {
  const urlParam = req.nextUrl.searchParams.get("url");

  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  // 1. Rate Limiting Defense Gate
  const rateLimit = cyberShield.checkRateLimit(clientIp);
  if (!rateLimit.allowed) {
    return new NextResponse(
      `<!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>CyberShield · Rate Limit Exceeded</title>
        <style>
          body { background: #0c1220; color: #f8f4ec; font-family: ui-sans-serif, system-ui, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
          .card { background: rgba(16, 24, 42, 0.95); border: 1px solid #f87171; border-radius: 16px; padding: 32px; max-width: 500px; text-align: center; }
          h2 { color: #f87171; font-size: 1.25rem; margin-top: 0; }
          p { color: rgba(248, 244, 236, 0.8); font-size: 0.9rem; }
        </style>
      </head>
      <body>
        <div class="card">
          <h2>Rate Limit Threshold Exceeded</h2>
          <p>CyberShield Firewall has detected excessive proxy request volume from your network. Please wait 60 seconds.</p>
        </div>
      </body>
      </html>`,
      { status: 429, headers: { "Content-Type": "text/html" } }
    );
  }

  if (!urlParam) {
    return new NextResponse(
      `<!DOCTYPE html><html><body style="font-family:sans-serif;background:#ecdcbc;color:#2e2515;padding:2rem;">
        <h2>Temple CyberShield Proxy</h2>
        <p>No URL provided. Usage: <code>?url=https://example.com</code></p>
      </body></html>`,
      { status: 400, headers: { "Content-Type": "text/html" } }
    );
  }

  // 2. YouTube Direct Embed Safeguard
  const lowerUrl = urlParam.toLowerCase();
  if (
    urlParam.includes("temple://youtube") ||
    lowerUrl.includes("youtube.com") ||
    lowerUrl.includes("youtu.be")
  ) {
    let vid = "jfKfPfyJRdk";
    try {
      const match = urlParam.match(/(?:v=|youtu\.be\/|embed\/)([^&?/\s]{11})/);
      if (match && match[1]) {
        vid = match[1];
      }
    } catch {}
    return NextResponse.redirect(`https://www.youtube-nocookie.com/embed/${vid}?autoplay=1`);
  }

  // 3. Temple Protocol Internal Handling
  if (urlParam.includes("temple://")) {
    return new NextResponse(
      `<!DOCTYPE html><html><body style="font-family:sans-serif;background:#ecdcbc;color:#2e2515;padding:2rem;">
        <h2>Temple Internal Protocol</h2>
        <p>Internal scheme <code>${urlParam}</code> handled natively by Temple OS.</p>
      </body></html>`,
      { status: 200, headers: { "Content-Type": "text/html" } }
    );
  }

  // 4. CyberShield Deep URL & Threat Inspection
  const inspection = cyberShield.inspectUrl(urlParam, clientIp);
  if (!inspection.allowed) {
    return new NextResponse(
      `<!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>CyberShield Firewall · Threat Intercepted</title>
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
            background: rgba(16, 24, 42, 0.95);
            border: 1px solid rgba(248, 113, 113, 0.6);
            border-radius: 16px;
            padding: 32px;
            max-width: 520px;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0,0,0,0.6);
          }
          .shield-icon {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 48px;
            height: 48px;
            border-radius: 50%;
            background: rgba(248, 113, 113, 0.15);
            color: #f87171;
            margin-bottom: 16px;
          }
          h2 { color: #f87171; margin-top: 0; font-size: 1.25rem; text-transform: uppercase; letter-spacing: 0.1em; }
          .badge {
            display: inline-block;
            background: rgba(248, 113, 113, 0.2);
            color: #fca5a5;
            padding: 4px 10px;
            border-radius: 9999px;
            font-size: 0.75rem;
            font-weight: 700;
            margin-bottom: 12px;
            letter-spacing: 0.05em;
          }
          p { color: rgba(248, 244, 236, 0.8); font-size: 0.88rem; line-height: 1.5; }
          .code {
            font-family: monospace;
            background: rgba(0,0,0,0.5);
            padding: 8px 12px;
            border-radius: 6px;
            color: #fca5a5;
            font-size: 0.8rem;
            word-break: break-all;
            margin-top: 12px;
          }
          .footer {
            margin-top: 24px;
            font-size: 0.75rem;
            color: rgba(248, 244, 236, 0.5);
          }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="shield-icon" aria-hidden="true">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#ffd27d" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              <path d="m9 12 2 2 4-4"/>
            </svg>
          </div>
          <div class="badge">CYBERSHIELD DEFENSE PROTOCOL</div>
          <h2>Threat Intercepted</h2>
          <p>The CyberShield backend firewall blocked this request to protect against unauthorized data exfiltration and internal network penetration.</p>
          <div class="code">${inspection.violation}</div>
          <div class="footer">Target: ${urlParam.slice(0, 70)}... · Rule Category: ${inspection.category}</div>
        </div>
      </body>
      </html>`,
      { status: 403, headers: { "Content-Type": "text/html" } }
    );
  }

  // 5. Safe Upstream Dispatch with Outbound Sanitization
  try {
    const targetUrlString = inspection.sanitizedUrl;
    const outboundHeaders = cyberShield.sanitizeOutboundHeaders(req.headers);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const response = await fetch(targetUrlString, {
      signal: controller.signal,
      headers: outboundHeaders,
      redirect: "follow",
    });

    clearTimeout(timeout);

    const contentType = response.headers.get("content-type") || "text/html";
    const cleanedHeaders = cyberShield.sanitizeInboundHeaders(response.headers);

    // 6. HTML Isolation & Anti-Exfiltration Injections
    if (contentType.includes("text/html")) {
      let html = await response.text();

      const baseTag = `<base href="${targetUrlString}">`;
      const isolationShield = `
        <script>
          (function() {
            try {
              // 1. Prohibit external iframes from reaching parent OS DOM or localStorage
              Object.defineProperty(window, 'top', { get: function() { return window; } });
              Object.defineProperty(window, 'parent', { get: function() { return window; } });
              // 2. Isolate document cookies and credentials from exfiltration
              try { Object.defineProperty(document, 'cookie', { get: function() { return ''; }, set: function() {} }); } catch(e) {}
            } catch(err) {}
          })();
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
        html = html.replace(/<head[^>]*>/i, `$&${baseTag}${isolationShield}${darkScrollbars}${interceptScript}`);
      } else {
        html = `${baseTag}${isolationShield}${darkScrollbars}${interceptScript}${html}`;
      }

      return new NextResponse(html, {
        status: response.status,
        headers: cleanedHeaders,
      });
    }

    // Pass through non-HTML binary / media data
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
        <title>CyberShield · Gateway Timeout</title>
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
            background: rgba(16, 24, 42, 0.85);
            border: 1px solid rgba(255, 210, 125, 0.3);
            border-radius: 16px;
            padding: 32px;
            max-width: 520px;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0,0,0,0.5);
          }
          h2 { color: #ffd27d; margin-top: 0; font-size: 1.25rem; text-transform: uppercase; letter-spacing: 0.1em; }
          p { color: rgba(248, 244, 236, 0.8); font-size: 0.9rem; line-height: 1.5; }
          .code { font-family: monospace; background: rgba(0,0,0,0.4); padding: 6px 10px; border-radius: 6px; color: #f87171; font-size: 0.8rem; word-break: break-all; }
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
          .btn:hover { background: rgba(255, 210, 125, 0.35); }
        </style>
      </head>
      <body>
        <div class="card">
          <h2>Proxy Dispatch Failed</h2>
          <p>Could not safely reach the requested destination through the CyberShield tunnel.</p>
          <div class="code">${errorMsg}</div>
          <br>
          <a class="btn" href="${inspection.sanitizedUrl}" target="_blank" rel="noopener noreferrer">
            Open Directly in Host Tab ↗
          </a>
        </div>
      </body>
      </html>`,
      { status: 502, headers: { "Content-Type": "text/html" } }
    );
  }
}

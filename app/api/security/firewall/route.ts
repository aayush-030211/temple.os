import { NextRequest, NextResponse } from "next/server";
import { cyberShield } from "@/lib/security/firewall";

export async function GET(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  const telemetry = cyberShield.getTelemetry();

  return NextResponse.json({
    status: "active",
    shieldLevel: "ACTIVE",
    clientIp: ip,
    timestamp: Date.now(),
    stats: telemetry.stats,
    recentEvents: telemetry.recentEvents.slice(0, 30),
    protections: {
      antiSsrf: "Enabled (Private and Loopback Targets Blocked)",
      dataLossPrevention: "Enabled (Query Token Redaction Active)",
      xssDefense: "Enabled (Payload Filtering Active)",
      sqliDefense: "Enabled (Pattern Filter Active)",
      rateLimiter: "Enabled (120 req/min Window)",
      originIsolation: "Enabled (Sandbox CSP Headers)",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { url } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "Missing 'url' string parameter" }, { status: 400 });
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    const rateCheck = cyberShield.checkRateLimit(ip);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          allowed: false,
          error: "Rate limit threshold exceeded",
          category: "RATE_LIMIT",
        },
        { status: 429 }
      );
    }

    const inspection = cyberShield.inspectUrl(url, ip);

    return NextResponse.json({
      allowed: inspection.allowed,
      sanitizedUrl: inspection.sanitizedUrl,
      violation: inspection.violation || null,
      category: inspection.category || null,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Inspection failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

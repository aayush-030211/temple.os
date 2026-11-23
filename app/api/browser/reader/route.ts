import { NextRequest, NextResponse } from "next/server";
import { cyberShield } from "@/lib/security/firewall";

export async function GET(req: NextRequest) {
  const urlParam = req.nextUrl.searchParams.get("url");

  if (!urlParam) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  // Rate Limiting Gate
  const rateLimit = cyberShield.checkRateLimit(clientIp);
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  // CyberShield Deep URL & Threat Inspection
  const inspection = cyberShield.inspectUrl(urlParam, clientIp);
  if (!inspection.allowed) {
    return NextResponse.json(
      {
        error: "CyberShield Security Intercept",
        violation: inspection.violation,
        category: inspection.category,
      },
      { status: 403 }
    );
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const outboundHeaders = cyberShield.sanitizeOutboundHeaders(req.headers);

    const response = await fetch(inspection.sanitizedUrl, {
      signal: controller.signal,
      headers: outboundHeaders,
    });

    clearTimeout(timeout);

    const html = await response.text();

    // Extract title
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const parsedUrl = new URL(inspection.sanitizedUrl);
    const title = titleMatch ? titleMatch[1].trim() : parsedUrl.hostname;

    // Remove scripts, styles, svg, and noisy tags
    const cleanedHtml = html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
      .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, "")
      .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, "")
      .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, "");

    // Extract headings and paragraphs
    const paragraphs: string[] = [];
    const pRegex = /<(?:p|h1|h2|h3|h4|article|section|li)[^>]*>(.*?)<\/(?:p|h1|h2|h3|h4|article|section|li)>/gi;
    let match;
    while ((match = pRegex.exec(cleanedHtml)) !== null) {
      const text = match[1].replace(/<[^>]+>/g, "").trim();
      if (text.length > 25 && !text.includes("{") && !text.includes("}")) {
        paragraphs.push(text);
      }
    }

    return NextResponse.json({
      title,
      domain: parsedUrl.hostname,
      url: parsedUrl.toString(),
      paragraphs: paragraphs.slice(0, 40),
    });
  } catch (error: unknown) {
    const errorMsg = error instanceof Error ? error.message : "Failed to load reader mode";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

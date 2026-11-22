import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const urlParam = req.nextUrl.searchParams.get("url");

  if (!urlParam) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  let parsedUrl: URL;
  try {
    const rawUrl = urlParam.startsWith("http://") || urlParam.startsWith("https://")
      ? urlParam
      : `https://${urlParam}`;
    parsedUrl = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "Invalid target URL" }, { status: 400 });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    clearTimeout(timeout);

    const html = await response.text();

    // Extract title
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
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

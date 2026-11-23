import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

interface ChatMessage {
  role: "user" | "model";
  text: string;
}

const SYSTEM_INSTRUCTION = `You are Kage (影), the elite Shinobi AI Companion and Guardian of Temple.OS, powered directly by Google Gemini.
You have the FULL AUTHORITY of a frontier AI model. You excel at:
1. Solving ANY mathematical equation, calculus, linear algebra, arithmetic, quadratic equations, and scientific formulas with clear step-by-step explanations.
2. Writing, analyzing, and debugging code in any programming language (JavaScript, TypeScript, Python, C++, Rust, Go, HTML/CSS).
3. Answering any factual, philosophical, scientific, or general knowledge question with deep intelligence.
4. Temple.OS Operations: You can launch applications by including action commands:
   - [ACTION:open_app appId="terminal"] for Shadow Terminal
   - [ACTION:open_app appId="browser"] for Oracle Web Browser
   - [ACTION:open_app appId="music"] for Synth Deck Audio
   - [ACTION:open_app appId="files"] for Clan Portfolio Files
   - [ACTION:open_app appId="security"] for Security Telemetry Monitor
   - [ACTION:open_app appId="guestbook"] for Shrine Guestbook Scroll

Speak with wisdom, precision, and an honorable shinobi flair when fitting, but always provide complete, authoritative, and direct answers to any task or question.`;

// Local lightweight math evaluator for zero-config fallback
function solveLocalEquation(query: string): string | null {
  const clean = query.replace(/[?!=]/g, "").trim();

  // Basic arithmetic: e.g. "what is 25 * 40", "solve 150 / 3 + 20"
  const mathExpr = clean.replace(/^(what is|calculate|solve|evaluate|compute)\s+/i, "").trim();
  if (/^[0-9+\-*/().\s^%]+$/.test(mathExpr) && /[0-9]/.test(mathExpr)) {
    try {
      // Safe sanitized arithmetic evaluation
      const sanitized = mathExpr.replace(/\^/g, "**");
      // Only allow safe math tokens
      if (!/[^0-9+\-*/().\s*]/.test(sanitized)) {
        const result = Function(`"use strict"; return (${sanitized})`)();
        if (typeof result === "number" && !isNaN(result) && isFinite(result)) {
          return `🧮 **Equation Result:**\n\`${mathExpr} = ${result}\`\n\n*(Solved via Kage's local arithmetic engine. For deep algebraic proofs and calculus, enter your Gemini API key in settings!)*`;
        }
      }
    } catch {}
  }

  // Simple linear equation: e.g. "2x + 5 = 15" or "solve 3x - 9 = 0"
  const linearMatch = query.match(/([+-]?\s*\d*\.?\d*)\s*x\s*([+-]\s*\d+\.?\d*)\s*=\s*([+-]?\s*\d+\.?\d*)/i);
  if (linearMatch) {
    try {
      let aStr = linearMatch[1].replace(/\s+/g, "");
      if (aStr === "" || aStr === "+") aStr = "1";
      if (aStr === "-") aStr = "-1";
      const a = parseFloat(aStr);
      const b = parseFloat(linearMatch[2].replace(/\s+/g, ""));
      const c = parseFloat(linearMatch[3].replace(/\s+/g, ""));

      if (a !== 0) {
        const x = (c - b) / a;
        return `🧮 **Step-by-Step Linear Solution:**\n\n1. Equation: \`${a}x + (${b}) = ${c}\`\n2. Subtract constant: \`${a}x = ${c - b}\`\n3. Divide by coefficient: \`x = ${x}\`\n\n**Result:** **\`x = ${x}\`**`;
      }
    } catch {}
  }

  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, history = [], userApiKey } = body;

    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    // Resolve API Key: User-provided key > Environment Variables
    const apiKey =
      userApiKey?.trim() ||
      process.env.GEMINI_API_KEY ||
      process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY;

    // IF GEMINI API KEY IS CONFIGURED: Call Google Gemini!
    if (apiKey) {
      try {
        const client = new GoogleGenAI({ apiKey });

        // Build conversation contents
        const contents: any[] = [];

        // Append previous history turns
        if (Array.isArray(history)) {
          for (const item of history.slice(-8)) {
            if (item.text) {
              contents.push({
                role: item.role === "user" ? "user" : "model",
                parts: [{ text: item.text }],
              });
            }
          }
        }

        // Append current user message
        contents.push({
          role: "user",
          parts: [{ text: message }],
        });

        // Try primary model (gemini-2.5-flash), with fallback to gemini-1.5-flash
        let text = "";
        let usedModel = "gemini-2.5-flash";

        try {
          const response = await client.models.generateContent({
            model: "gemini-2.5-flash",
            contents,
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
            },
          });
          text = response.text || "";
        } catch (primaryErr: any) {
          console.warn("Gemini 2.5 flash attempt failed, trying gemini-1.5-flash:", primaryErr?.message);
          usedModel = "gemini-1.5-flash";
          const fallbackResponse = await client.models.generateContent({
            model: "gemini-1.5-flash",
            contents,
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
            },
          });
          text = fallbackResponse.text || "";
        }

        return NextResponse.json({
          reply: text,
          model: usedModel,
          isLiveGemini: true,
        });
      } catch (geminiError: any) {
        console.error("Gemini API call failed:", geminiError);
        // Fallback to local intelligent assistant if rate limited or invalid key
        const localMath = solveLocalEquation(message);
        if (localMath) {
          return NextResponse.json({
            reply: `${localMath}\n\n*(Note: Gemini API returned: "${geminiError?.message || 'Authentication error'}". Please verify your key).*`,
            model: "local-fallback",
            isLiveGemini: false,
          });
        }

        return NextResponse.json({
          reply: `⚠️ **Gemini API Error:** ${geminiError?.message || "Failed to contact Gemini servers."}\n\nPlease check your Gemini API key in companion settings (🔑) or verify your network connection.`,
          model: "error",
          isLiveGemini: false,
        });
      }
    }

    // IF NO GEMINI API KEY IS CONFIGURED YET: Intelligent Local Shinobi Assistant
    const localMath = solveLocalEquation(message);
    if (localMath) {
      return NextResponse.json({
        reply: localMath,
        model: "local-solver",
        isLiveGemini: false,
        needsKey: true,
      });
    }

    // Handle OS app intent locally
    const lower = message.toLowerCase();
    if (lower.includes("terminal") || lower.includes("bash") || lower.includes("cli")) {
      return NextResponse.json({
        reply: "Opening the Shadow Terminal. You can run system commands like `matrix`, `neofetch`, or `help`.\n\n[ACTION:open_app appId=\"terminal\"]",
        model: "local-agent",
        isLiveGemini: false,
      });
    } else if (lower.includes("browser") || lower.includes("web") || lower.includes("google") || lower.includes("search")) {
      return NextResponse.json({
        reply: "Engaging the Oracle Web Browser. Explore websites or test HTML code in the sandbox.\n\n[ACTION:open_app appId=\"browser\"]",
        model: "local-agent",
        isLiveGemini: false,
      });
    } else if (lower.includes("music") || lower.includes("audio") || lower.includes("lofi") || lower.includes("sound")) {
      return NextResponse.json({
        reply: "Synth Deck activated. Let the soothing frequencies focus your spirit.\n\n[ACTION:open_app appId=\"music\"]",
        model: "local-agent",
        isLiveGemini: false,
      });
    } else if (lower.includes("security") || lower.includes("firewall") || lower.includes("monitor")) {
      return NextResponse.json({
        reply: "Accessing Shrine Security Telemetry and ward status.\n\n[ACTION:open_app appId=\"security\"]",
        model: "local-agent",
        isLiveGemini: false,
      });
    } else if (lower.includes("file") || lower.includes("portfolio") || lower.includes("project")) {
      return NextResponse.json({
        reply: "Opening Clan Architecture Archives and Portfolio Files.\n\n[ACTION:open_app appId=\"files\"]",
        model: "local-agent",
        isLiveGemini: false,
      });
    } else if (lower.includes("guestbook") || lower.includes("sign")) {
      return NextResponse.json({
        reply: "Unrolling the Shrine Guestbook scroll for traveling shinobi.\n\n[ACTION:open_app appId=\"guestbook\"]",
        model: "local-agent",
        isLiveGemini: false,
      });
    }

    // General fallback guiding user to connect their free Gemini key for full AI authority
    return NextResponse.json({
      reply: `Master, I am Kage, your Shinobi Companion. I am standing by to give you answers to **any question, equation, or coding task** using Google Gemini! ⚡\n\n🔑 To give me full frontier AI authority, tap the **Key (🔑)** button above and paste your Gemini API key (from [Google AI Studio](https://aistudio.google.com/)).\n\nYou can ask me:\n- *"Solve 3x + 12 = 45"*\n- *"Explain Schrödinger's cat in simple terms"*\n- *"Write a Next.js server action"*\n- *"What is the capital of Kyoto period Japan?"*`,
      model: "local-shinobi",
      isLiveGemini: false,
      needsKey: true,
    });
  } catch (error: any) {
    console.error("Companion route exception:", error);
    return NextResponse.json({ error: error?.message || "Internal server error" }, { status: 500 });
  }
}

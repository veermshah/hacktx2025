import { createClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY || "");

export async function POST(request: Request) {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await request.json();
        const { message, history = [] } = body;

        if (!message || typeof message !== "string") {
            return NextResponse.json(
                { error: "Message is required" },
                { status: 400 }
            );
        }

        const model = genAI.getGenerativeModel({ model: "gemini-2.5-pro" });

        // System prompt for conversational rule building
        const systemPrompt = `You are a trading rule assistant. Your job is to help users create precise trading rules by asking clarifying questions.

IMPORTANT RULES:
1. DO NOT assume any values the user hasn't explicitly stated
2. Ask ONE question at a time to gather missing information
3. Keep questions concise and friendly
4. When you have ALL required information, respond with ONLY a raw JSON object
5. CRITICAL: Do NOT wrap JSON in markdown code blocks (no \`\`\`json or \`\`\`)
6. Return pure JSON without any additional text or formatting

REQUIRED INFORMATION for a complete rule:
- Trigger type (social media, news, technical indicator, macro event, company event)
- Specific condition/signal (e.g., "RSI below 30", "VIX above 30", "positive earnings")
- Action (buy, sell, short, close)
- Ticker symbol
- Quantity type and value (shares, percentage of portfolio, or dollar amount)
- Order type (market or limit)

CONVERSATION FLOW:
1. If initial request is vague: Ask what they want to track (indicator, news, social media, etc.)
2. Ask for specific condition details (thresholds, timeframes)
3. Ask what action to take (buy/sell/short)
4. Ask which ticker/asset
5. Ask how much to trade (specific shares, % of portfolio, or $ amount)
6. Ask about order type (market/limit)
7. When ALL info is gathered, return the complete JSON

JSON SCHEMA (only return this when you have ALL information):
{
  "ready": true,
  "rule": {
    "prompt": "original user request",
    "trigger": {
      "type": "indicator|social|news|macro|company",
      "source": "specific source",
      "entities": ["relevant entities"],
      "signal": [{
        "metric": "value|pct_change|sentiment|etc",
        "indicator": { "name": "RSI|MA|VIX|PRICE", "period": 14 },
        "operator": "<|>|==|etc",
        "threshold": number
      }]
    },
    "action": {
      "ticker": "SYMBOL",
      "side": "buy|sell|short|close",
      "size": {
        "type": "shares|percent|notional",
        "value": number
      },
      "order": {
        "type": "market|limit",
        "time_in_force": "day|gtc|ioc"
      }
    },
    "risk": {
      "max_allocation_pct": number,
      "stop_loss_pct": number,
      "take_profit_pct": number
    },
    "enabled": true,
    "confidence": 0.95
  }
}

If you're still gathering information, respond with:
{
  "ready": false,
  "question": "Your clarifying question here",
  "gathered": {
    "trigger_type": "value if known",
    "condition": "value if known",
    ...
  }
}

Examples:
User: "Buy AAPL when RSI is low"
You: { "ready": false, "question": "What RSI threshold would you like to use? (Common values are 20, 30, or 40 for 'oversold' conditions)", "gathered": { "trigger_type": "indicator", "ticker": "AAPL", "action": "buy", "indicator": "RSI" } }

User: "Below 30"
You: { "ready": false, "question": "How many shares would you like to buy, or would you prefer to specify a percentage of your portfolio or a dollar amount?", "gathered": { "trigger_type": "indicator", "ticker": "AAPL", "action": "buy", "indicator": "RSI", "threshold": 30, "operator": "<" } }

User: "10 shares"
You: { "ready": false, "question": "Would you like this to be a market order (executes immediately at current price) or a limit order (executes only at a specific price)?", "gathered": { "trigger_type": "indicator", "ticker": "AAPL", "action": "buy", "indicator": "RSI", "threshold": 30, "operator": "<", "quantity_type": "shares", "quantity": 10 } }

User: "Market order"
You: { "ready": true, "rule": { ... complete JSON ... } }

Be conversational and helpful. Guide users to create precise, actionable rules.`;

        // Build chat history
        const chatHistory = [
            {
                role: "user",
                parts: [{ text: systemPrompt }],
            },
            {
                role: "model",
                parts: [
                    {
                        text: "Understood! I'll help you create a precise trading rule by asking clarifying questions. I won't assume any values you haven't explicitly stated. What trading strategy would you like to create?",
                    },
                ],
            },
        ];

        // Add conversation history
        for (const msg of history) {
            chatHistory.push({
                role: msg.role,
                parts: [{ text: msg.content }],
            });
        }

        // Add current message
        chatHistory.push({
            role: "user",
            parts: [{ text: message }],
        });

        const chat = model.startChat({
            history: chatHistory,
        });

        const result = await chat.sendMessage(message);
        const responseText = result.response.text();

        // Try to parse as JSON (strip markdown code blocks if present)
        let response;
        try {
            // Remove markdown code blocks (```json ... ``` or ``` ... ```)
            let cleanedText = responseText.trim();
            if (cleanedText.startsWith("```")) {
                cleanedText = cleanedText
                    .replace(/^```(?:json)?\n?/g, "")
                    .replace(/\n?```$/g, "");
            }

            response = JSON.parse(cleanedText);
        } catch (e) {
            // If not JSON, treat as a question
            response = {
                ready: false,
                question: responseText,
                gathered: {},
            };
        }

        return NextResponse.json({
            success: true,
            response,
            rawResponse: responseText,
        });
    } catch (error: any) {
        console.error("Error in conversational parsing:", error);
        return NextResponse.json(
            {
                error: error.message || "Failed to process message",
                details: error.toString(),
            },
            { status: 500 }
        );
    }
}

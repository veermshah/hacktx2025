import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY || "");

export interface ParsedRule {
    prompt: string;
    id?: string | number;
    trigger: Trigger;
    condition?: string;
    action: Action;
    risk?: Risk;
    horizon?:
        | string
        | {
              hold_for?: string;
              until?: string;
              trailing_stop_pct?: number;
          };
    confidence?: number;
    attribution?: string[];
    backtest?: {
        universe?: string;
        lookback?: string;
        rebalance?: string;
    };
    notes?: string;
    enabled: boolean;
    metadata: {
        parsedAt: string;
        originalPrompt: string;
    };
}

export type Trigger =
    | SocialTrigger
    | NewsTrigger
    | MacroTrigger
    | CompanyTrigger
    | IndicatorTrigger
    | CustomTrigger;

export interface BaseTrigger {
    type: string;
    source: string;
    entities?: string[];
    signal?: Signal | Signal[];
    filters?: {
        ticker?: string;
        lang?: string;
        min_followers?: number;
        [key: string]: any;
    };
}

export interface SocialTrigger extends BaseTrigger {
    type: "social";
    source: "x" | "truth_social" | "reddit" | "youtube" | "tiktok";
}

export interface NewsTrigger extends BaseTrigger {
    type: "news";
    source: "cnbc_rss" | "bloomberg_rss" | "reuters_rss" | "wsj_rss";
}

export interface MacroTrigger extends BaseTrigger {
    type: "macro";
    source: "bls" | "fred" | "cboe" | "ecb" | "boc" | "boe";
}

export interface CompanyTrigger extends BaseTrigger {
    type: "company";
    source: "sec_rss" | "press_release" | "earnings_feed";
}

export interface IndicatorTrigger extends BaseTrigger {
    type: "indicator";
    source: "market_data";
    entities: string[];
    signal: Signal | Signal[];
}

export interface CustomTrigger extends BaseTrigger {
    type: "custom";
    source: "multi" | "custom";
}

export interface Signal {
    id?: string;
    source?: string;
    metric:
        | "sentiment"
        | "keyword"
        | "event"
        | "surprise"
        | "value"
        | "pct_change"
        | "value_spread_pct"
        | "cross_over"
        | "cross_under"
        | "slope"
        | "volatility"
        | "custom";
    indicator?: IndicatorSpec;
    compare_to?: IndicatorSpec;
    operator?: "<" | "<=" | "==" | ">=" | ">" | "contains" | "not_contains";
    threshold?: number | string | boolean;
    window?: string;
    units?: string;
}

export interface IndicatorSpec {
    name:
        | "PRICE"
        | "SMA"
        | "EMA"
        | "WMA"
        | "RSI"
        | "MACD"
        | "VWAP"
        | "VIX"
        | "CUSTOM";
    period?: number | null;
    on?: "open" | "high" | "low" | "close" | "typical" | null;
    params?: Record<string, any>;
}

export interface Action {
    ticker: string;
    side: "buy" | "sell" | "short" | "close";
    size: {
        type: "notional" | "shares" | "percent";
        value: number;
        of?: "portfolio" | "position";
    };
    order?: {
        type?: "market" | "limit" | "stop";
        limit?: number | null;
        stop?: number | null;
        time_in_force?: "DAY" | "GTC" | "IOC" | "FOK";
    };
}

export interface Risk {
    max_allocation_pct?: number;
    stop_loss_pct?: number;
    take_profit_pct?: number;
    trailing_stop_pct?: number;
    cooldown?: string;
    data_quality_checks?: (
        | "no_bad_tick"
        | "no_split_gap"
        | "price_halts_ok"
        | "no_stale_bar"
    )[];
}

export async function parseNaturalLanguageRule(
    prompt: string
): Promise<ParsedRule> {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-pro" });

    const systemPrompt = `You are an expert event-driven trading rule parser. Convert natural language trading strategies into highly structured JSON rules following a comprehensive schema.

THE SCHEMA SUPPORTS:

1. TRIGGER TYPES:
   - social: Twitter/X, Reddit, YouTube, TikTok, Truth Social
   - news: CNBC, Bloomberg, Reuters, WSJ RSS feeds
   - macro: Economic data (BLS, FRED, CBOE VIX, Central Banks)
   - company: SEC filings, press releases, earnings
   - indicator: Technical indicators (RSI, MACD, SMA, EMA, VWAP, VIX, etc.)
   - custom: Multi-source or custom triggers

2. SIGNAL METRICS:
   - sentiment: Positive/negative sentiment analysis
   - keyword: Specific keyword detection
   - event: Event occurrence (earnings, filings, etc.)
   - surprise: Beat/miss expectations
   - value: Absolute value check
   - pct_change: Percentage change
   - value_spread_pct: Spread percentage
   - cross_over / cross_under: Indicator crossovers
   - slope: Trend direction
   - volatility: Volatility measures
   - custom: Custom metrics

3. INDICATORS:
   - PRICE, SMA, EMA, WMA, RSI, MACD, VWAP, VIX, CUSTOM
   - Each can specify period, price type (open/high/low/close/typical), and custom params

4. ACTIONS:
   - side: buy, sell, short, close
   - size types: notional (dollar amount), shares (quantity), percent (% of portfolio/position)
   - order types: market, limit, stop
   - time_in_force: DAY, GTC, IOC, FOK

5. RISK MANAGEMENT:
   - max_allocation_pct: Maximum position size as % of portfolio
   - stop_loss_pct: Stop loss percentage
   - take_profit_pct: Take profit percentage
   - trailing_stop_pct: Trailing stop percentage
   - cooldown: Time period before rule can fire again (e.g., "1d", "1w")
   - data_quality_checks: ["no_bad_tick", "no_split_gap", "price_halts_ok", "no_stale_bar"]

6. HORIZON (optional):
   - String description OR object with:
     - hold_for: Duration (e.g., "1d", "1w", "1mo")
     - until: Specific condition
     - trailing_stop_pct: Trailing stop percentage

EXAMPLES:

Example 1: Social Sentiment
Input: "Buy TSLA when Elon Musk tweets positively about Tesla"
Output:
{
  "trigger": {
    "type": "social",
    "source": "x",
    "entities": ["elonmusk"],
    "signal": {
      "metric": "sentiment",
      "threshold": "positive",
      "window": "5m"
    },
    "filters": {
      "ticker": "TSLA"
    }
  },
  "condition": "Positive sentiment from @elonmusk about Tesla",
  "action": {
    "ticker": "TSLA",
    "side": "buy",
    "size": {
      "type": "percent",
      "value": 10,
      "of": "portfolio"
    },
    "order": {
      "type": "market",
      "time_in_force": "DAY"
    }
  },
  "risk": {
    "max_allocation_pct": 15,
    "stop_loss_pct": -5
  },
  "confidence": 0.85
}

Example 2: Technical Indicator
Input: "Buy AAPL when RSI drops below 30 and price is above 200-day MA"
Output:
{
  "trigger": {
    "type": "indicator",
    "source": "market_data",
    "entities": ["AAPL"],
    "signal": [
      {
        "metric": "value",
        "indicator": {
          "name": "RSI",
          "period": 14,
          "on": "close"
        },
        "operator": "<",
        "threshold": 30
      },
      {
        "metric": "cross_over",
        "indicator": {
          "name": "PRICE",
          "on": "close"
        },
        "compare_to": {
          "name": "SMA",
          "period": 200,
          "on": "close"
        },
        "operator": ">"
      }
    ]
  },
  "condition": "RSI < 30 AND price > 200-day SMA",
  "action": {
    "ticker": "AAPL",
    "side": "buy",
    "size": {
      "type": "percent",
      "value": 10,
      "of": "portfolio"
    },
    "order": {
      "type": "market",
      "time_in_force": "DAY"
    }
  },
  "risk": {
    "max_allocation_pct": 20,
    "stop_loss_pct": -8,
    "take_profit_pct": 15
  },
  "confidence": 0.9
}

Example 3: Volatility / VIX
Input: "Sell SPY if VIX goes above 30"
Output:
{
  "trigger": {
    "type": "indicator",
    "source": "market_data",
    "entities": ["VIX"],
    "signal": {
      "metric": "value",
      "indicator": {
        "name": "VIX"
      },
      "operator": ">",
      "threshold": 30
    }
  },
  "condition": "VIX > 30",
  "action": {
    "ticker": "SPY",
    "side": "sell",
    "size": {
      "type": "percent",
      "value": 100,
      "of": "position"
    },
    "order": {
      "type": "market",
      "time_in_force": "DAY"
    }
  },
  "risk": {
    "cooldown": "1d"
  },
  "confidence": 0.92
}

Example 4: News Event
Input: "Buy META when there's positive earnings news"
Output:
{
  "trigger": {
    "type": "company",
    "source": "earnings_feed",
    "entities": ["META"],
    "signal": {
      "metric": "surprise",
      "operator": ">",
      "threshold": 0,
      "units": "eps_beat"
    }
  },
  "condition": "Earnings beat expectations",
  "action": {
    "ticker": "META",
    "side": "buy",
    "size": {
      "type": "percent",
      "value": 5,
      "of": "portfolio"
    },
    "order": {
      "type": "market",
      "time_in_force": "DAY"
    }
  },
  "horizon": {
    "hold_for": "1w"
  },
  "risk": {
    "max_allocation_pct": 10,
    "trailing_stop_pct": -3
  },
  "confidence": 0.78
}

DURATION FORMAT: Use format like "1s", "5m", "1h", "1d", "1w", "1mo", "1y"

IMPORTANT RULES:
1. Always extract the stock ticker
2. Identify the trigger type (social, news, macro, company, indicator, custom)
3. Determine the signal metric and set appropriate thresholds
4. Set realistic default size (10% of portfolio if not specified)
5. Include risk management when appropriate
6. Set confidence based on rule clarity (0.0-1.0)
7. Use proper operators: <, <=, ==, >=, >, contains, not_contains
8. For social triggers, include entity handles/names
9. For indicator triggers, specify the indicator name and parameters
10. Multiple conditions should be in signal array

Return ONLY valid JSON matching this structure. No markdown, no explanations.`;

    const result = await model.generateContent([
        systemPrompt,
        `\n\nUser prompt: "${prompt}"\n\nReturn ONLY the JSON object for the trigger, action, and other fields. Do not include "prompt", "enabled", or "metadata" - those will be added automatically.`,
    ]);

    const response = result.response.text();

    // Clean up response - remove markdown code blocks if present
    let cleanedResponse = response
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();

    try {
        const parsed = JSON.parse(cleanedResponse);

        // Build the complete rule with required fields
        const completeRule: ParsedRule = {
            prompt,
            enabled: true,
            metadata: {
                parsedAt: new Date().toISOString(),
                originalPrompt: prompt,
            },
            ...parsed, // Spread the LLM-generated fields
        };

        return completeRule;
    } catch (error) {
        console.error("Failed to parse Gemini response:", cleanedResponse);
        throw new Error("Failed to parse AI response into structured rule");
    }
}

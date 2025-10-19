# AI Trading Rules System - Architecture Documentation

## System Overview

This is an automated trading system that converts natural language trading strategies into executable rules using AI, then automatically executes them before market open via the Alpaca paper trading API.

## Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                          │
│                       (Next.js Dashboard)                       │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 │ User enters: "Sell SPY if VIX goes above 30"
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                     GEMINI AI PARSER                            │
│                   (src/lib/gemini.ts)                           │
│                                                                 │
│  Converts plain English → Structured JSON:                     │
│  {                                                              │
│    condition: { type: "volatility", threshold: 30, ... }       │
│    action: { type: "sell", symbol: "SPY", ... }                │
│  }                                                              │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 │ Parsed rule saved
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                    SUPABASE DATABASE                            │
│                                                                 │
│  Tables:                                                        │
│  • rules: Store all user trading rules                         │
│  • rule_executions: Log every execution attempt                │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 │ Scheduled trigger: 9:25 AM ET daily
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                      CRON SCHEDULER                             │
│                   (src/lib/scheduler.ts)                        │
│                                                                 │
│  Runs: Monday-Friday at 9:25 AM ET                            │
│  (5 minutes before market open)                                │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 │ Fetch all active rules
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                     RULE EXECUTOR                               │
│                 (src/lib/rule-executor.ts)                      │
│                                                                 │
│  For each rule:                                                │
│  1. Evaluate condition                                         │
│  2. If met, execute action                                     │
│  3. Log results                                                │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 │ Check market conditions
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                   MARKET DATA PROVIDER                          │
│                  (src/lib/market-data.ts)                       │
│                                                                 │
│  Evaluates conditions:                                         │
│  • Technical indicators (RSI, MA, MACD)                        │
│  • Volatility (VIX)                                            │
│  • Price levels                                                │
│  • Social sentiment (future)                                   │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 │ If condition met → execute trade
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                    ALPACA PAPER TRADING                         │
│                    (src/lib/alpaca.ts)                          │
│                                                                 │
│  • Place market orders                                         │
│  • Check positions                                             │
│  • Get account info                                            │
│  • Fetch real-time prices                                      │
└─────────────────────────────────────────────────────────────────┘
```

## Component Breakdown

### 1. Frontend (Next.js)

**Files:**

-   `src/app/dashboard/page.tsx` - Server component
-   `src/app/dashboard/DashboardClient.tsx` - Client component with UI

**Features:**

-   Natural language rule input
-   Rule management (enable/disable/delete)
-   Manual execution trigger
-   Execution history display

### 2. AI Parser (Gemini)

**File:** `src/lib/gemini.ts`

**Input:**

```typescript
"Sell SPY if VIX goes above 30";
```

**Output:**

```typescript
{
  prompt: string,
  condition: {
    type: "volatility" | "technical_indicator" | "price" | "social_sentiment",
    parameters: {
      symbol: string,
      indicator: string,
      threshold: number,
      comparison: "above" | "below" | "crosses_above" | "crosses_below"
    }
  },
  action: {
    type: "buy" | "sell" | "alert",
    symbol: string,
    quantity?: number,
    percentOfPortfolio?: number
  },
  enabled: boolean,
  metadata: {
    parsedAt: string,
    confidence: number
  }
}
```

**Prompt Engineering:**

-   System prompt defines rule types and examples
-   Requests specific JSON format
-   Includes confidence scoring

### 3. Database (Supabase)

**Tables:**

```sql
-- Rules table
rules (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users,
  rule JSONB,  -- Stores parsed rule structure
  status TEXT,  -- 'active' or 'inactive'
  created_at TIMESTAMP
)

-- Execution log table
rule_executions (
  id UUID PRIMARY KEY,
  rule_id UUID REFERENCES rules,
  executed_at TIMESTAMP,
  condition_met BOOLEAN,
  executed BOOLEAN,
  success BOOLEAN,
  message TEXT,
  order_details JSONB,
  error TEXT
)
```

**Row Level Security:**

-   Users can only see/modify their own rules
-   Service role can log executions

### 4. Scheduler (node-cron)

**File:** `src/lib/scheduler.ts`

**Cron Expression:**

```
25 9 * * 1-5
│  │ │ │ └─── Weekday (1-5 = Mon-Fri)
│  │ │ └───── Month (*)
│  │ └─────── Day (*)
│  └───────── Hour (9 = 9 AM)
└──────────── Minute (25)
```

**Timezone:** America/New_York (Eastern Time)

**What it does:**

1. Runs every weekday at 9:25 AM ET
2. Fetches all active rules from database
3. Executes each rule sequentially
4. Logs results to `rule_executions` table

### 5. Rule Executor

**File:** `src/lib/rule-executor.ts`

**Execution Flow:**

```typescript
async function executeRule(rule) {
    // 1. Check if rule is active
    if (!rule.enabled || rule.status !== "active") return;

    // 2. Evaluate condition
    const conditionMet = await evaluateCondition(rule.condition);

    // 3. If condition met, execute action
    if (conditionMet) {
        if (action.type === "buy" || action.type === "sell") {
            // Calculate quantity
            const quantity = await calculateOrderQuantity(symbol, percent);

            // Place order
            await placeOrder({ symbol, quantity, side: action.type });
        }
    }

    // 4. Log execution
    await logExecution(rule.id, result);
}
```

### 6. Market Data Provider

**File:** `src/lib/market-data.ts`

**Data Sources:**

-   Alpaca Market Data API for prices and bars
-   Built-in calculations for technical indicators

**Indicators Supported:**

1. **RSI (Relative Strength Index)**

    - Period: 14 days (default)
    - Formula: RSI = 100 - (100 / (1 + RS))
    - Where RS = Average Gain / Average Loss

2. **Moving Average**

    - Simple Moving Average (SMA)
    - Periods: 50-day, 200-day
    - Formula: MA = Sum(prices) / period

3. **VIX (Volatility Index)**

    - Fetched from Alpaca
    - Real-time volatility measure

4. **Price Comparisons**
    - Current price vs threshold
    - Price vs moving averages

**Condition Evaluation:**

```typescript
switch (condition.type) {
    case "technical_indicator":
        const indicators = await getTechnicalIndicators(symbol);
        return indicators.rsi < threshold;

    case "volatility":
        const vix = await getVIX();
        return vix > threshold;

    case "price":
        const price = await getCurrentPrice(symbol);
        return price > threshold;
}
```

### 7. Alpaca Integration

**File:** `src/lib/alpaca.ts`

**Features:**

-   Place market orders (buy/sell)
-   Get account information
-   Check positions
-   Fetch real-time prices
-   Get market clock (open/closed status)

**Safety Measures:**

-   Paper trading only (ALPACA_PAPER=true)
-   Position size limits (default 10% of portfolio)
-   Pre-trade validation (check existing positions)
-   Market hours validation

## API Endpoints

### POST /api/parse

**Purpose:** Parse natural language into rule structure

**Request:**

```json
{
    "prompt": "Sell SPY if VIX goes above 30"
}
```

**Response:**

```json
{
    "success": true,
    "rule": {
        "id": "uuid",
        "user_id": "uuid",
        "rule": {
            /* parsed structure */
        },
        "status": "active"
    },
    "parsed": {
        /* full parsed rule */
    }
}
```

### POST /api/execute

**Purpose:** Manually trigger rule execution

**Response:**

```json
{
    "success": true,
    "results": [
        {
            "ruleId": "uuid",
            "success": true,
            "executed": true,
            "conditionMet": true,
            "message": "SELL order placed for 10 shares of SPY"
        }
    ],
    "summary": {
        "total": 5,
        "executed": 2,
        "conditionsMet": 3,
        "errors": 0
    }
}
```

### GET /api/rules

**Purpose:** Get all user's rules

### POST /api/rules

**Purpose:** Create new rule manually (JSON)

### PATCH /api/rules/[id]

**Purpose:** Update rule status

### DELETE /api/rules/[id]

**Purpose:** Delete rule

## Data Flow Example

### Example: "Sell SPY if VIX goes above 30"

1. **User Input:**

    ```
    User types in dashboard: "Sell SPY if VIX goes above 30"
    ```

2. **AI Parsing:**

    ```typescript
    POST /api/parse
    → Gemini processes prompt
    → Returns structured JSON
    ```

3. **Database Storage:**

    ```sql
    INSERT INTO rules (user_id, rule, status)
    VALUES ('user-123', {parsed_json}, 'active')
    ```

4. **Scheduled Execution (9:25 AM):**

    ```typescript
    Scheduler triggers
    → Fetch all active rules
    → For each rule:
      - Get current VIX value: 32
      - Compare: 32 > 30 ✓
      - Condition met!
    ```

5. **Order Execution:**

    ```typescript
    → Calculate position size: 10% of $10,000 = $1,000
    → Get SPY price: $450
    → Calculate quantity: $1,000 / $450 = 2 shares
    → Place order: SELL 2 SPY at market
    ```

6. **Logging:**
    ```sql
    INSERT INTO rule_executions (
      rule_id, executed_at, condition_met,
      executed, success, message, order_details
    )
    VALUES (
      'rule-456', NOW(), true,
      true, true, 'SELL order placed...',
      {order_json}
    )
    ```

## Security Considerations

1. **Authentication:** Supabase handles user auth
2. **Row Level Security:** Users only see their own data
3. **API Keys:** Stored in environment variables
4. **Paper Trading:** No real money at risk
5. **Rate Limiting:** Sequential execution prevents API abuse
6. **Input Validation:** Gemini parsing validates structure

## Scalability

**Current Limits:**

-   ~100 rules per user (Supabase free tier)
-   ~60 API calls/minute to Alpaca
-   Sequential execution (1 rule/second)

**To Scale:**

-   Upgrade Supabase plan
-   Implement parallel execution with rate limiting
-   Cache market data (reduce API calls)
-   Use message queue (RabbitMQ/Redis)

## Monitoring & Debugging

**Logs to Check:**

1. Console logs during execution
2. `rule_executions` table
3. Alpaca order history
4. Supabase logs

**Health Checks:**

```typescript
// Check scheduler is running
GET /api/health

// Check Alpaca connection
getClock() → market status

// Check database connection
supabase.from('rules').select('count')
```

## Future Enhancements

1. **Backtesting Engine:** Test rules on historical data
2. **Portfolio Optimizer:** Rebalance based on rules
3. **Risk Management:** Stop-loss, position sizing
4. **Multi-Asset:** Crypto, forex, options
5. **Advanced Indicators:** MACD, Bollinger Bands, Fibonacci
6. **Social Integration:** Twitter, Reddit sentiment
7. **Notifications:** Email, SMS, Push on executions
8. **Paper-to-Live:** Automated promotion after testing

## Tech Stack Summary

-   **Frontend:** Next.js 15, React 19, TailwindCSS
-   **Backend:** Next.js API Routes
-   **Database:** Supabase (PostgreSQL)
-   **Auth:** Supabase Auth
-   **AI:** Google Gemini 1.5
-   **Trading:** Alpaca Paper Trading API
-   **Scheduling:** node-cron
-   **Deployment:** Vercel/Railway/Docker

## Environment Variables

```bash
NEXT_PUBLIC_SUPABASE_URL         # Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY    # Supabase public key
GOOGLE_GEMINI_API_KEY            # Gemini AI key
ALPACA_API_KEY                   # Alpaca key ID
ALPACA_SECRET_KEY                # Alpaca secret
ALPACA_PAPER                     # true/false
ENABLE_SCHEDULER                 # true/false
TWITTER_BEARER_TOKEN             # Optional
```

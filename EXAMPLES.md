# Trading Rules - Examples & Testing

## Example Rules

### 1. Basic VIX Volatility Rule

**Plain English:**

```
Sell SPY if VIX goes above 30
```

**Parsed JSON:**

```json
{
    "prompt": "Sell SPY if VIX goes above 30",
    "condition": {
        "type": "volatility",
        "parameters": {
            "symbol": "SPY",
            "indicator": "VIX",
            "threshold": 30,
            "comparison": "above"
        }
    },
    "action": {
        "type": "sell",
        "symbol": "SPY",
        "percentOfPortfolio": 10
    },
    "enabled": true
}
```

**What it does:**

-   Checks VIX every morning at 9:25 AM
-   If VIX > 30, sells 10% portfolio worth of SPY
-   Uses market order

---

### 2. RSI Oversold with MA Filter

**Plain English:**

```
Buy AAPL when RSI drops below 30 and price is above 200-day MA
```

**Parsed JSON:**

```json
{
    "prompt": "Buy AAPL when RSI drops below 30 and price is above 200-day MA",
    "condition": {
        "type": "combined",
        "parameters": {
            "symbol": "AAPL",
            "conditions": [
                {
                    "indicator": "RSI",
                    "threshold": 30,
                    "comparison": "below"
                },
                {
                    "indicator": "price",
                    "comparison": "above",
                    "reference": "MA",
                    "period": 200
                }
            ],
            "logic": "AND"
        }
    },
    "action": {
        "type": "buy",
        "symbol": "AAPL",
        "percentOfPortfolio": 10
    },
    "enabled": true
}
```

**What it does:**

-   Calculates AAPL's 14-day RSI
-   Calculates 200-day moving average
-   If RSI < 30 AND current price > 200-day MA, buys AAPL
-   Buys 10% of portfolio value

---

### 3. Social Sentiment Rule (Future)

**Plain English:**

```
Buy TSLA when Elon Musk tweets positively about Tesla
```

**Parsed JSON:**

```json
{
    "prompt": "Buy TSLA when Elon Musk tweets positively about Tesla",
    "condition": {
        "type": "social_sentiment",
        "parameters": {
            "symbol": "TSLA",
            "socialSource": "twitter",
            "keywords": ["Tesla", "TSLA", "Elon Musk"],
            "sentiment": "positive",
            "timeframe": "24h"
        }
    },
    "action": {
        "type": "buy",
        "symbol": "TSLA",
        "percentOfPortfolio": 5
    },
    "enabled": true
}
```

**What it does:**

-   Monitors Twitter for mentions of Tesla/Elon
-   Analyzes sentiment (positive/negative/neutral)
-   If positive sentiment detected in last 24h, buys TSLA
-   Note: Requires Twitter API integration

---

### 4. Simple Price Alert

**Plain English:**

```
Alert me when Bitcoin crosses $100,000
```

**Parsed JSON:**

```json
{
    "prompt": "Alert me when Bitcoin crosses $100,000",
    "condition": {
        "type": "price",
        "parameters": {
            "symbol": "BTCUSD",
            "threshold": 100000,
            "comparison": "crosses_above"
        }
    },
    "action": {
        "type": "alert",
        "symbol": "BTCUSD"
    },
    "enabled": true
}
```

**What it does:**

-   Monitors Bitcoin price
-   When price crosses above $100,000, sends alert
-   No trading action, just notification

---

## Testing Guide

### Local Testing

1. **Set up test environment:**

```bash
# In .env.local, ensure:
ALPACA_PAPER=true  # Paper trading!
ENABLE_SCHEDULER=false  # Don't auto-run during dev
```

2. **Create a test rule:**

```typescript
// Test with simple price rule
"Buy AAPL if price drops below 150";
```

3. **Manual execution:**

-   Click "Execute All Rules Now" in dashboard
-   Check console logs for evaluation results
-   Verify in Alpaca dashboard (paper account)

### API Testing

Test the parse endpoint:

```bash
curl -X POST http://localhost:3000/api/parse \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Sell SPY if VIX goes above 30"}'
```

Test the execute endpoint:

```bash
curl -X POST http://localhost:3000/api/execute
```

### Database Testing

Check stored rules:

```sql
SELECT
  id,
  rule->>'prompt' as prompt,
  rule->'action'->>'type' as action_type,
  rule->'action'->>'symbol' as symbol,
  status,
  created_at
FROM rules
ORDER BY created_at DESC;
```

Check execution history:

```sql
SELECT
  r.rule->>'prompt' as prompt,
  re.executed_at,
  re.condition_met,
  re.executed,
  re.success,
  re.message,
  re.order_details
FROM rule_executions re
JOIN rules r ON r.id = re.rule_id
ORDER BY re.executed_at DESC
LIMIT 20;
```

### Scheduler Testing

Enable scheduler in development:

```bash
# Add to .env.local
ENABLE_SCHEDULER=true
```

Test cron expression:

```typescript
// In src/lib/scheduler.ts, temporarily change to every minute:
const cronExpression = "* * * * *"; // Every minute for testing

// Remember to change back to:
const cronExpression = "25 9 * * 1-5"; // 9:25 AM Mon-Fri
```

### Mock Data Testing

Create a test script:

```typescript
// test/test-rules.ts
import { evaluateCondition } from "@/lib/market-data";
import { executeRule } from "@/lib/rule-executor";

async function testRule() {
    const mockRule = {
        id: "test-123",
        status: "active",
        rule: {
            prompt: "Test rule",
            condition: {
                type: "volatility",
                parameters: {
                    symbol: "SPY",
                    indicator: "VIX",
                    threshold: 30,
                    comparison: "above",
                },
            },
            action: {
                type: "sell",
                symbol: "SPY",
                percentOfPortfolio: 10,
            },
            enabled: true,
        },
    };

    const result = await executeRule(mockRule);
    console.log("Execution result:", result);
}

testRule();
```

## Common Scenarios

### Scenario 1: Market Crash Protection

```
Sell SPY if VIX goes above 30
Sell QQQ if VIX goes above 35
Buy TLT if VIX goes above 40
```

### Scenario 2: Value Buying

```
Buy AAPL when RSI drops below 30 and price is above 200-day MA
Buy GOOGL when RSI drops below 30 and price is above 200-day MA
Buy MSFT when RSI drops below 30 and price is above 200-day MA
```

### Scenario 3: Momentum Trading

```
Buy SPY when price crosses above 50-day MA
Sell SPY when price crosses below 50-day MA
```

### Scenario 4: Earnings Alerts

```
Alert me when AAPL reports earnings
Alert me when TSLA price moves more than 5% in one day
```

## Performance Monitoring

Track rule effectiveness:

```sql
-- Success rate by rule
SELECT
  r.rule->>'prompt' as rule,
  COUNT(*) as total_executions,
  SUM(CASE WHEN re.executed THEN 1 ELSE 0 END) as trades_placed,
  SUM(CASE WHEN re.condition_met THEN 1 ELSE 0 END) as conditions_met,
  ROUND(AVG(CASE WHEN re.condition_met THEN 1 ELSE 0 END) * 100, 2) as condition_met_pct
FROM rule_executions re
JOIN rules r ON r.id = re.rule_id
GROUP BY r.id, r.rule
ORDER BY total_executions DESC;
```

## Debugging Tips

1. **Enable verbose logging:**

```typescript
// In market-data.ts, add console.logs
console.log("Current VIX:", vix);
console.log("Threshold:", threshold);
console.log("Comparison:", comparison);
```

2. **Check Alpaca connection:**

```typescript
import { getClock } from "@/lib/alpaca";

const clock = await getClock();
console.log("Market status:", clock);
```

3. **Verify Gemini parsing:**

```typescript
import { parseNaturalLanguageRule } from "@/lib/gemini";

const result = await parseNaturalLanguageRule("Sell SPY if VIX goes above 30");
console.log("Parsed:", JSON.stringify(result, null, 2));
```

4. **Test market data:**

```typescript
import { getTechnicalIndicators, getVIX } from "@/lib/market-data";

const indicators = await getTechnicalIndicators("AAPL");
console.log("AAPL indicators:", indicators);

const vix = await getVIX();
console.log("Current VIX:", vix);
```

## Safety Checklist Before Going Live

-   [ ] Test all rules in paper trading for at least 2 weeks
-   [ ] Verify Alpaca account has sufficient buying power
-   [ ] Set appropriate position sizes (don't over-leverage)
-   [ ] Test emergency stop (disable all rules)
-   [ ] Monitor execution logs daily
-   [ ] Set up alerts for errors/failures
-   [ ] Have backup plan if scheduler fails
-   [ ] Understand tax implications
-   [ ] Review and adjust rules regularly

## Next Features to Implement

1. **Stop Loss/Take Profit**: Automatic exit strategies
2. **Position Sizing**: Dynamic based on volatility
3. **Backtesting**: Test rules on historical data
4. **Email Notifications**: Alert on executions
5. **Portfolio Rebalancing**: Automatic adjustment
6. **Multi-timeframe Analysis**: Combine daily/weekly signals
7. **Options Trading**: Calls/puts based on rules
8. **Crypto Support**: 24/7 monitoring and execution

# Trading Rules Automation - Setup Guide

This guide will help you set up the AI-powered trading rules system that executes automatically before market open.

## Overview

The system allows users to:

1. **Describe trading strategies in plain English** (e.g., "Sell SPY if VIX goes above 30")
2. **AI parses rules** using Google Gemini to understand conditions and actions
3. **Automated execution** every morning at 9:25 AM ET (5 minutes before market open)
4. **Paper trading** via Alpaca API for risk-free testing

## Architecture

```
User Input (Plain English)
    ↓
Google Gemini AI (Parse to structured JSON)
    ↓
Supabase Database (Store rules)
    ↓
Cron Scheduler (9:25 AM ET daily)
    ↓
Rule Evaluator (Check market conditions)
    ↓
Alpaca API (Execute trades)
```

## Prerequisites

1. **Supabase Account**: For user authentication and database
2. **Google Gemini API Key**: For natural language processing
3. **Alpaca Paper Trading Account**: For executing trades

## Step 1: Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. In the SQL Editor, run the schema from `supabase-schema.sql`:
    ```sql
    -- This creates the rules and rule_executions tables
    ```
3. Get your Supabase credentials:
    - Project URL
    - Anon/Public Key

## Step 2: Get Google Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Copy the key

## Step 3: Set Up Alpaca Paper Trading

1. Go to [alpaca.markets](https://alpaca.markets)
2. Sign up for a free account
3. Switch to Paper Trading mode
4. Go to "Your API Keys" section
5. Generate new API keys (Key ID and Secret Key)

## Step 4: Configure Environment Variables

Create a `.env.local` file in the project root:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Google Gemini
GOOGLE_GEMINI_API_KEY=your_gemini_api_key

# Alpaca Paper Trading
ALPACA_API_KEY=your_alpaca_api_key
ALPACA_SECRET_KEY=your_alpaca_secret_key
ALPACA_PAPER=true

# Optional: For social media monitoring (future feature)
TWITTER_BEARER_TOKEN=your_twitter_bearer_token
```

## Step 5: Install Dependencies

```bash
npm install
```

## Step 6: Run the Application

```bash
npm run dev
```

Visit `http://localhost:3000`

## Step 7: Enable Automated Execution

The scheduler runs automatically when the server starts. It will execute all active rules at:

-   **9:25 AM ET** every weekday (Monday-Friday)
-   5 minutes before market open

### To run as a background service:

**Option 1: PM2 (Recommended for production)**

```bash
npm install -g pm2
pm2 start npm --name "trading-bot" -- start
pm2 save
pm2 startup
```

**Option 2: Docker**

```bash
docker build -t trading-bot .
docker run -d -p 3000:3000 --env-file .env.local trading-bot
```

**Option 3: Cloud Deployment**

-   Deploy to Vercel, Railway, or any Node.js hosting
-   The scheduler will run automatically

## How to Use

### 1. Create a Trading Rule

Go to the dashboard and type in plain English:

**Examples:**

-   "Sell SPY if VIX goes above 30"
-   "Buy TSLA when Elon Musk tweets positively about Tesla"
-   "Buy AAPL when RSI drops below 30 and price is above 200-day MA"
-   "Alert me when Bitcoin crosses $100,000"

### 2. AI Parses the Rule

Gemini will automatically:

-   Extract the stock symbol (SPY, TSLA, AAPL)
-   Identify conditions (VIX > 30, RSI < 30, etc.)
-   Determine the action (buy, sell, alert)
-   Set parameters

### 3. Rule is Saved

The parsed rule is stored in Supabase with:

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

### 4. Automatic Execution

Every morning at 9:25 AM ET:

1. System checks all active rules
2. Fetches current market data (prices, indicators, VIX)
3. Evaluates conditions
4. Places orders via Alpaca if conditions are met
5. Logs execution results

### 5. Manual Testing

Click "Execute All Rules Now" button to test without waiting for scheduled time.

## Supported Rule Types

### 1. Technical Indicators

-   **RSI**: "Buy when RSI drops below 30"
-   **Moving Averages**: "Sell when price crosses below 200-day MA"
-   **MACD**: "Buy when MACD crosses above signal line" (coming soon)

### 2. Volatility

-   **VIX**: "Sell SPY if VIX goes above 30"

### 3. Price Conditions

-   **Threshold**: "Buy AAPL if price drops below $150"
-   **Combined**: "Buy when price is above 200-day MA and RSI below 30"

### 4. Social Sentiment (Coming Soon)

-   **Twitter**: "Buy TSLA when Elon tweets positively"
-   **News**: "Sell when negative news appears"

## Market Data Sources

The system uses:

-   **Alpaca Market Data API**: Real-time and historical price data
-   **Built-in calculations**: RSI, Moving Averages
-   **VIX data**: From Alpaca

## Safety Features

1. **Paper Trading**: All trades are simulated, no real money
2. **Position Checks**: Won't sell if you don't have the position
3. **Portfolio Limits**: Default to 10% of portfolio per trade
4. **Market Hours**: Only executes during market hours
5. **Execution Logs**: Track all rule evaluations and trades

## Monitoring

View execution history:

```sql
SELECT * FROM rule_executions
ORDER BY executed_at DESC
LIMIT 10;
```

## Troubleshooting

### Rules not executing?

1. Check environment variables are set
2. Verify Alpaca API keys are valid
3. Ensure market is open (Mon-Fri, 9:30 AM - 4:00 PM ET)
4. Check rule status is "active"

### Parsing errors?

1. Be specific with stock symbols
2. Use clear language ("when", "if", "above", "below")
3. Check Gemini API quota

### No market data?

1. Verify Alpaca account is active
2. Check symbol is valid (must be supported by Alpaca)
3. Ensure you have data permissions

## Advanced Configuration

### Change Execution Time

Edit `src/lib/scheduler.ts`:

```typescript
const cronExpression = "25 9 * * 1-5"; // 9:25 AM ET Mon-Fri
```

Cron format: `minute hour day month weekday`

### Add Custom Indicators

Edit `src/lib/market-data.ts` to add MACD, Bollinger Bands, etc.

### Customize Order Sizes

Modify default percentage in `src/lib/rule-executor.ts`:

```typescript
quantity = await calculateOrderQuantity(symbol, 10); // 10% default
```

## Production Checklist

-   [ ] Update `.env.local` with production credentials
-   [ ] Run database migrations in Supabase
-   [ ] Set up PM2 or containerize application
-   [ ] Configure monitoring/alerting
-   [ ] Test with paper trading thoroughly
-   [ ] Set up backup/recovery
-   [ ] Enable logging for debugging

## Next Steps

1. Test with paper trading for at least 1 month
2. Monitor execution logs daily
3. Refine rules based on performance
4. Add more complex conditions
5. Implement portfolio rebalancing
6. Add stop-loss/take-profit rules

## Support

For issues or questions:

1. Check logs in `rule_executions` table
2. Review execution summary in dashboard
3. Test rules manually with "Execute Now" button
4. Verify API credentials and quotas

## License

MIT

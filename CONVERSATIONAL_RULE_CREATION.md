# Conversational Rule Creation

## Overview

The rule creation system now uses a conversational AI approach powered by Gemini 2.5 Pro. Instead of making assumptions, the AI asks clarifying questions to build precise trading rules.

## How It Works

### 1. Initial Prompt

User enters their trading idea:

```
"Buy AAPL when RSI is low"
```

### 2. AI Asks Questions

The AI identifies missing information and asks ONE question at a time:

```
What RSI threshold would you like to use?
(Common values are 20, 30, or 40 for 'oversold' conditions)
```

### 3. User Responds

```
"Below 30"
```

### 4. AI Continues Gathering

```
How many shares would you like to buy, or would you prefer to specify
a percentage of your portfolio or a dollar amount?
```

### 5. User Provides Details

```
"10 shares"
```

### 6. Final Clarification

```
Would you like this to be a market order (executes immediately at current price)
or a limit order (executes only at a specific price)?
```

### 7. Rule Complete

Once all information is gathered, the AI shows a preview of the complete rule with all details filled in.

## Required Information

The AI will gather:

-   ✅ **Trigger Type**: Social media, news, technical indicator, macro event, company event
-   ✅ **Condition/Signal**: Specific thresholds (e.g., "RSI < 30", "VIX > 30")
-   ✅ **Action**: Buy, sell, short, or close
-   ✅ **Ticker Symbol**: Which stock/asset
-   ✅ **Quantity**: Exact shares, % of portfolio, or dollar amount
-   ✅ **Order Type**: Market or limit order

## UI Features

### Conversation View

-   **Chat-style Interface**: Messages appear in bubbles (user on right, AI on left)
-   **Gathered Info Display**: Shows what information has been collected so far
-   **Real-time Updates**: See the AI's questions and your responses in real-time

### Rule Preview

After all information is gathered:

-   **Trigger Details**: Type, source, entities
-   **Condition Breakdown**: All signals with operators and thresholds
-   **Action Summary**: Side, quantity, ticker, order details
-   **Risk Management**: Stop loss, take profit, allocation limits
-   **Confidence Score**: AI's confidence in the rule interpretation

## Examples

### Simple Technical Rule

```
User: "Buy 100 shares of AAPL when price crosses above 200-day moving average"

AI: "Would you like this to be a market order or limit order?"

User: "Market order"

AI: [Shows complete rule preview]
```

### Percentage-Based Position

```
User: "Sell SPY if VIX goes above 30"

AI: "How much of your SPY position would you like to sell?
You can specify shares, a percentage, or a dollar amount."

User: "All of it"

AI: "Would you like this to be a market order or limit order?"

User: "Market"

AI: [Shows complete rule preview]
```

### Vague Initial Request

```
User: "Trade TSLA based on sentiment"

AI: "What type of sentiment would you like to monitor?
For example:
- Social media (X/Twitter, Reddit)
- News articles (CNBC, Bloomberg)
- Analyst reports"

User: "X/Twitter, specifically Elon Musk's tweets"

AI: "Would you like to buy or sell TSLA when sentiment is positive or negative?"

User: "Buy when positive"

AI: "How many shares or what percentage of your portfolio
would you like to allocate?"

User: "5% of portfolio"

AI: "Would you like this to be a market order or limit order?"

User: "Market"

AI: [Shows complete rule preview]
```

## Benefits

✅ **No Assumptions**: AI never guesses - it always asks
✅ **Precise Rules**: Clear communication ensures accurate rule creation
✅ **Educational**: Questions help users understand what makes a complete rule
✅ **Flexible**: Works with any trading strategy complexity
✅ **Transparent**: Users see exactly what they're creating before confirmation

## Technical Details

### API Endpoint

-   **Route**: `/api/parse-conversational`
-   **Method**: POST
-   **Payload**: `{ message: string, history: ChatMessage[] }`
-   **Response**: `{ ready: boolean, question?: string, rule?: ParsedRule, gathered?: object }`

### State Management

-   `conversationMode`: Boolean to toggle conversation UI
-   `chatHistory`: Array of user/assistant messages
-   `gatheredInfo`: Object tracking collected information
-   `previewRule`: Final rule object when ready

### Conversation Flow

1. User submits initial prompt
2. System enters conversation mode
3. AI asks clarifying questions one by one
4. System tracks gathered information
5. When complete, AI returns `ready: true`
6. System shows rule preview
7. User confirms or cancels

## Future Enhancements

-   [ ] Edit gathered information inline
-   [ ] Save partial conversations
-   [ ] Rule templates based on conversation history
-   [ ] Multi-asset rules through conversation
-   [ ] Risk tolerance questions
-   [ ] Backtesting suggestions during conversation

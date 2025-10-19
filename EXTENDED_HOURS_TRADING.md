# Extended Hours Trading Configuration

## Overview

This application now supports **extended hours trading** in Alpaca paper trading, which allows you to place orders **outside of regular market hours** (before 9:30 AM and after 4:00 PM ET).

## What Changed

### 1. **Alpaca Order Placement** (`src/lib/alpaca.ts`)

Added `extended_hours` parameter to the order interface and function:

```typescript
export interface OrderParams {
    // ... other params
    extended_hours?: boolean; // Allow trading outside regular market hours
}

export async function placeOrder(params: OrderParams) {
    const order = await alpaca.createOrder({
        // ... other params
        extended_hours: params.extended_hours ?? true, // Default to true
    });
}
```

**Default Behavior:** Extended hours trading is now **enabled by default** (set to `true`).

### 2. **Rule Executor** (`src/lib/rule-executor.ts`)

Updated to enable extended hours when placing orders:

```typescript
const order = await placeOrder({
    symbol,
    qty: quantity,
    side: action.type,
    type: "market",
    time_in_force: "day",
    extended_hours: true, // ✅ Now trades anytime!
});
```

## Benefits

### ✅ **Anytime Trading**

-   Place orders 24/7 in paper trading mode
-   No need to wait for market open (9:30 AM ET)
-   Rules can execute at your scheduled time (default: 9:25 AM ET)

### ✅ **Flexible Scheduling**

-   Keep the current 9:25 AM schedule or change it to any time
-   Test trading strategies at different times of day
-   No errors when market is closed

### ✅ **Testing & Development**

-   Easier development and testing during off-hours
-   Immediate rule execution without waiting
-   Better for demos and presentations

## Important Notes

### 📝 **Paper Trading Only**

This configuration is ideal for **paper trading**. In live trading:

-   Extended hours have different liquidity
-   Wider bid-ask spreads
-   More price volatility
-   Not all stocks are available

### 📝 **Current Scheduler**

The scheduler still runs at **9:25 AM ET (Mon-Fri)** by default:

```typescript
const cronExpression = "25 9 * * 1-5"; // Mon-Fri at 9:25 AM
```

**To change the schedule time**, edit `src/lib/scheduler.ts`:

```typescript
// Examples:
"0 0 * * *"; // Daily at midnight
"*/15 * * * *"; // Every 15 minutes
"0 12 * * 1-5"; // Weekdays at noon
```

### 📝 **Manual Execution**

You can manually execute rules anytime via the dashboard "Execute All Rules Now" button or the API endpoint:

```bash
POST /api/execute
```

## Market Hours Reference

**Regular Market Hours (ET):**

-   Pre-market: 4:00 AM - 9:30 AM
-   Regular: 9:30 AM - 4:00 PM
-   After-hours: 4:00 PM - 8:00 PM

**With Extended Hours Enabled:**

-   You can trade from 4:00 AM - 8:00 PM ET
-   Paper trading: Anytime (simulated)

## Configuration Options

### Option 1: Keep Extended Hours (Recommended for Paper Trading)

**Current configuration** - No changes needed!

-   Orders can be placed anytime
-   Great for testing and development
-   Scheduled execution works even when market is closed

### Option 2: Disable Extended Hours (Live Trading Simulation)

If you want to simulate live trading restrictions:

**In `src/lib/alpaca.ts`:**

```typescript
extended_hours: params.extended_hours ?? false, // Change to false
```

**In `src/lib/rule-executor.ts`:**

```typescript
extended_hours: false, // Only trade during regular hours
```

### Option 3: Check Market Hours Before Trading

Add a market hours check in the rule executor:

```typescript
import { getClock } from "./alpaca";

// Before executing:
const clock = await getClock();
if (!clock.is_open) {
    result.message = "Market is closed";
    return result;
}
```

## Testing

### Test Extended Hours Trading:

1. Create a trading rule on the `/create-rule` page
2. Click "Execute All Rules Now" at any time (even when market is closed)
3. Check the Transactions page to see the order was placed
4. Verify in dashboard that positions updated

### Test Scheduled Execution:

1. Create active trading rules
2. Wait for the scheduled time (9:25 AM ET by default)
3. Or modify the cron schedule for immediate testing:
    ```typescript
    const cronExpression = "*/1 * * * *"; // Every minute (for testing)
    ```

## Troubleshooting

**Orders not placing?**

-   Check Alpaca API credentials in `.env.local`
-   Verify `ALPACA_PAPER=true` is set
-   Check server logs for errors
-   Ensure the symbol is valid

**Want to restore market hours restrictions?**

-   Set `extended_hours: false` in both files mentioned above
-   This will make paper trading behave like live trading

## Summary

🎉 **You can now trade anytime!** The application is configured for maximum flexibility in paper trading mode. Orders will be placed successfully regardless of market hours, making development, testing, and automated rule execution much easier.

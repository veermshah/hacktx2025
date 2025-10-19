import { createClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { getAccount, getPositions } from "@/lib/alpaca";

export async function GET() {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const [account, positions] = await Promise.all([
            getAccount(),
            getPositions(),
        ]);

        return NextResponse.json({
            account: {
                equity: parseFloat(account.equity),
                cash: parseFloat(account.cash),
                buyingPower: parseFloat(account.buying_power),
                portfolioValue: parseFloat(account.portfolio_value),
                daytradeCount: account.daytrade_count,
                patternDayTrader: account.pattern_day_trader,
                tradingBlocked: account.trading_blocked,
                accountBlocked: account.account_blocked,
                status: account.status,
            },
            positions: positions.map((pos: any) => ({
                symbol: pos.symbol,
                qty: parseFloat(pos.qty),
                avgEntryPrice: parseFloat(pos.avg_entry_price),
                currentPrice: parseFloat(pos.current_price),
                marketValue: parseFloat(pos.market_value),
                costBasis: parseFloat(pos.cost_basis),
                unrealizedPL: parseFloat(pos.unrealized_pl),
                unrealizedPLPC: parseFloat(pos.unrealized_plpc),
                side: pos.side,
            })),
        });
    } catch (error: any) {
        console.error("Error fetching account data:", error);
        return NextResponse.json(
            { error: error.message || "Failed to fetch account data" },
            { status: 500 }
        );
    }
}

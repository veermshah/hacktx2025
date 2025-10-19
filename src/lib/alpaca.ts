import Alpaca from "@alpacahq/alpaca-trade-api";

// Initialize Alpaca client
export const alpaca = new Alpaca({
    keyId: process.env.ALPACA_API_KEY || "",
    secretKey: process.env.ALPACA_SECRET_KEY || "",
    paper: process.env.ALPACA_PAPER === "true",
    baseUrl: process.env.ALPACA_BASE_URL || "https://paper-api.alpaca.markets",
    usePolygon: false,
});

export interface OrderParams {
    symbol: string;
    qty?: number;
    notional?: number; // Dollar amount
    side: "buy" | "sell";
    type: "market" | "limit";
    time_in_force: "day" | "gtc" | "ioc" | "fok";
    limit_price?: number;
    extended_hours?: boolean; // Allow trading outside regular market hours
}

export async function placeOrder(params: OrderParams) {
    try {
        const order = await alpaca.createOrder({
            symbol: params.symbol,
            qty: params.qty,
            notional: params.notional,
            side: params.side,
            type: params.type,
            time_in_force: params.time_in_force,
            limit_price: params.limit_price,
            extended_hours: params.extended_hours ?? true, // Default to true for paper trading
        });
        return order;
    } catch (error) {
        console.error("Error placing order:", error);
        throw error;
    }
}

export async function getAccount() {
    return await alpaca.getAccount();
}

export async function getPositions() {
    return await alpaca.getPositions();
}

export async function getPosition(symbol: string) {
    try {
        return await alpaca.getPosition(symbol);
    } catch (error) {
        return null; // No position exists
    }
}

export async function getClock() {
    return await alpaca.getClock();
}

export async function getLatestPrice(symbol: string): Promise<number> {
    try {
        const snapshot = await alpaca.getSnapshot(symbol);
        return snapshot.LatestTrade.Price;
    } catch (error) {
        console.error(`Error getting price for ${symbol}:`, error);
        throw error;
    }
}

export async function getAccountEquity(): Promise<number> {
    const account = await getAccount();
    return parseFloat(account.equity);
}

export async function calculateOrderQuantity(
    symbol: string,
    percentOfPortfolio: number
): Promise<number> {
    const equity = await getAccountEquity();
    const price = await getLatestPrice(symbol);
    const dollarAmount = equity * (percentOfPortfolio / 100);
    const quantity = Math.floor(dollarAmount / price);
    return quantity;
}

export async function getOrders(params?: {
    status?: "open" | "closed" | "all";
    limit?: number;
    after?: string;
    until?: string;
    direction?: "asc" | "desc";
}) {
    try {
        return await alpaca.getOrders({
            status: params?.status || "all",
            limit: params?.limit || 100,
            after: params?.after,
            until: params?.until,
            direction: params?.direction || "desc",
            nested: true,
            symbols: undefined,
        });
    } catch (error) {
        console.error("Error getting orders:", error);
        throw error;
    }
}

export async function getActivities(params?: {
    activityTypes?: string;
    date?: string;
    until?: string;
    after?: string;
    direction?: "asc" | "desc";
    pageSize?: number;
}) {
    try {
        return await alpaca.getAccountActivities({
            activityTypes: params?.activityTypes,
            date: params?.date,
            until: params?.until,
            after: params?.after,
            direction: params?.direction || "desc",
            pageSize: params?.pageSize || 100,
            pageToken: undefined,
        });
    } catch (error) {
        console.error("Error getting activities:", error);
        throw error;
    }
}

export async function getPortfolioHistory(params?: {
    period?: string;
    timeframe?: string;
    dateEnd?: string;
    extendedHours?: boolean;
}) {
    try {
        return await alpaca.getPortfolioHistory({
            period: params?.period || "1M",
            timeframe: params?.timeframe || "1D",
            date_end: params?.dateEnd,
            extended_hours: params?.extendedHours || false,
            date_start: undefined,
        });
    } catch (error) {
        console.error("Error getting portfolio history:", error);
        throw error;
    }
}

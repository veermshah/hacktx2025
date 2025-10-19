import { alpaca } from "./alpaca";
import axios from "axios";

export interface TechnicalIndicatorData {
    symbol: string;
    rsi?: number;
    macd?: { value: number; signal: number; histogram: number };
    ma?: { [period: number]: number };
    currentPrice: number;
}

// Calculate RSI from price data
function calculateRSI(prices: number[], period: number = 14): number {
    if (prices.length < period + 1) {
        throw new Error("Not enough data to calculate RSI");
    }

    let gains = 0;
    let losses = 0;

    // Calculate initial average gain/loss
    for (let i = 1; i <= period; i++) {
        const change = prices[i] - prices[i - 1];
        if (change > 0) {
            gains += change;
        } else {
            losses += Math.abs(change);
        }
    }

    let avgGain = gains / period;
    let avgLoss = losses / period;

    // Calculate subsequent values
    for (let i = period + 1; i < prices.length; i++) {
        const change = prices[i] - prices[i - 1];
        const gain = change > 0 ? change : 0;
        const loss = change < 0 ? Math.abs(change) : 0;

        avgGain = (avgGain * (period - 1) + gain) / period;
        avgLoss = (avgLoss * (period - 1) + loss) / period;
    }

    const rs = avgGain / avgLoss;
    const rsi = 100 - 100 / (1 + rs);

    return rsi;
}

// Calculate Simple Moving Average
function calculateMA(prices: number[], period: number): number {
    if (prices.length < period) {
        throw new Error("Not enough data to calculate MA");
    }

    const recentPrices = prices.slice(-period);
    const sum = recentPrices.reduce((a, b) => a + b, 0);
    return sum / period;
}

export async function getTechnicalIndicators(
    symbol: string
): Promise<TechnicalIndicatorData> {
    try {
        // Get historical bars from Alpaca (last 100 days)
        const end = new Date();
        const start = new Date();
        start.setDate(start.getDate() - 100);

        const bars = await alpaca.getBarsV2(symbol, {
            start: start.toISOString().split("T")[0],
            end: end.toISOString().split("T")[0],
            timeframe: "1Day",
            limit: 100,
        });

        const prices: number[] = [];
        for await (const bar of bars) {
            prices.push(bar.ClosePrice);
        }

        if (prices.length === 0) {
            throw new Error(`No price data available for ${symbol}`);
        }

        const currentPrice = prices[prices.length - 1];

        // Calculate indicators
        const data: TechnicalIndicatorData = {
            symbol,
            currentPrice,
        };

        // RSI (14-period)
        if (prices.length >= 15) {
            data.rsi = calculateRSI(prices, 14);
        }

        // Moving Averages (50, 200 day)
        data.ma = {};
        if (prices.length >= 50) {
            data.ma[50] = calculateMA(prices, 50);
        }
        if (prices.length >= 200) {
            data.ma[200] = calculateMA(prices, 200);
        }

        return data;
    } catch (error) {
        console.error(
            `Error getting technical indicators for ${symbol}:`,
            error
        );
        throw error;
    }
}

export async function getVIX(): Promise<number> {
    try {
        // VIX is available through Alpaca
        const snapshot = await alpaca.getSnapshot("VIX");
        return snapshot.LatestTrade.Price;
    } catch (error) {
        console.error("Error getting VIX:", error);
        throw error;
    }
}

export async function checkSocialSentiment(
    keywords: string[],
    source: string = "twitter"
): Promise<{ sentiment: "positive" | "negative" | "neutral"; score: number }> {
    // This is a placeholder - you'd need to implement actual social media monitoring
    // Options:
    // 1. Twitter API (requires authentication)
    // 2. News API for sentiment analysis
    // 3. Third-party sentiment analysis services

    console.log(
        `Checking ${source} sentiment for keywords:`,
        keywords.join(", ")
    );

    // For now, return neutral
    // In production, you'd integrate with Twitter API or news APIs
    return {
        sentiment: "neutral",
        score: 0.5,
    };
}

export async function evaluateCondition(
    condition: any,
    symbol: string
): Promise<boolean> {
    try {
        switch (condition.type) {
            case "technical_indicator": {
                const indicators = await getTechnicalIndicators(symbol);
                const { indicator, threshold, comparison, period } =
                    condition.parameters;

                let currentValue: number | undefined;

                if (indicator === "RSI") {
                    currentValue = indicators.rsi;
                } else if (indicator === "MA") {
                    currentValue = indicators.ma?.[period || 200];
                } else if (indicator === "price") {
                    currentValue = indicators.currentPrice;
                }

                if (currentValue === undefined) {
                    console.log(`Indicator ${indicator} not available`);
                    return false;
                }

                console.log(
                    `Evaluating: ${indicator} ${currentValue} ${comparison} ${threshold}`
                );

                switch (comparison) {
                    case "above":
                        return currentValue > threshold;
                    case "below":
                        return currentValue < threshold;
                    case "crosses_above":
                    case "crosses_below":
                        // Would need historical state to detect crossovers
                        console.log("Crossover detection not implemented yet");
                        return false;
                    default:
                        return false;
                }
            }

            case "volatility": {
                const vix = await getVIX();
                const { threshold, comparison } = condition.parameters;

                console.log(
                    `Evaluating: VIX ${vix} ${comparison} ${threshold}`
                );

                switch (comparison) {
                    case "above":
                        return vix > threshold;
                    case "below":
                        return vix < threshold;
                    default:
                        return false;
                }
            }

            case "social_sentiment": {
                const { keywords, sentiment: targetSentiment } =
                    condition.parameters;
                const { sentiment } = await checkSocialSentiment(keywords);

                console.log(
                    `Social sentiment: ${sentiment} (target: ${targetSentiment})`
                );

                return sentiment === targetSentiment;
            }

            case "price": {
                const currentPrice = await alpaca
                    .getSnapshot(symbol)
                    .then((s) => s.LatestTrade.Price);
                const { threshold, comparison } = condition.parameters;

                console.log(
                    `Evaluating: Price ${currentPrice} ${comparison} ${threshold}`
                );

                switch (comparison) {
                    case "above":
                        return currentPrice > threshold;
                    case "below":
                        return currentPrice < threshold;
                    default:
                        return false;
                }
            }

            case "combined": {
                // For complex rules with multiple conditions
                // Implement AND/OR logic
                console.log("Combined conditions not implemented yet");
                return false;
            }

            default:
                console.log(`Unknown condition type: ${condition.type}`);
                return false;
        }
    } catch (error) {
        console.error("Error evaluating condition:", error);
        return false;
    }
}

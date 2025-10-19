import { createClient } from "@supabase/supabase-js";
import { evaluateCondition } from "./market-data";
import {
    placeOrder,
    calculateOrderQuantity,
    getPosition,
    getLatestPrice,
} from "./alpaca";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
);

export interface ExecutionResult {
    ruleId: string;
    success: boolean;
    executed: boolean;
    conditionMet: boolean;
    message: string;
    orderDetails?: any;
    error?: string;
}

export async function executeRule(rule: any): Promise<ExecutionResult> {
    const result: ExecutionResult = {
        ruleId: rule.id,
        success: false,
        executed: false,
        conditionMet: false,
        message: "",
    };

    try {
        // Check if rule is enabled
        if (!rule.rule.enabled || rule.status !== "active") {
            result.message = "Rule is disabled";
            return result;
        }

        const { trigger, action, risk } = rule.rule;
        const symbol = action?.ticker || trigger?.entities?.[0];

        if (!symbol) {
            result.error = "No symbol specified in rule";
            return result;
        }

        console.log(`Evaluating rule ${rule.id} for ${symbol}...`);

        // Evaluate the trigger/condition
        // For now, we'll use the old evaluateCondition if it exists,
        // otherwise we'll check if trigger type is "indicator"
        let conditionMet = false;

        if (trigger?.type === "indicator" && trigger.signal) {
            // Extract old-style condition for backward compatibility
            const signals = Array.isArray(trigger.signal)
                ? trigger.signal
                : [trigger.signal];

            for (const signal of signals) {
                if (signal.indicator) {
                    const oldCondition = {
                        type: "technical_indicator",
                        parameters: {
                            symbol: symbol,
                            indicator: signal.indicator.name,
                            threshold: signal.threshold,
                            comparison:
                                signal.operator === ">"
                                    ? "above"
                                    : signal.operator === "<"
                                    ? "below"
                                    : "equals",
                            period: signal.indicator.period,
                        },
                    };
                    conditionMet = await evaluateCondition(
                        oldCondition,
                        symbol
                    );
                    if (!conditionMet) break; // All conditions must be true
                } else {
                    // For non-indicator triggers, assume condition is met for now
                    conditionMet = true;
                }
            }
        } else {
            // For social, news, macro, company triggers - assume met for now
            // In production, you'd integrate real-time feeds
            console.log(
                `Non-indicator trigger type: ${trigger?.type}, assuming condition met`
            );
            conditionMet = true;
        }

        result.conditionMet = conditionMet;

        if (!conditionMet) {
            result.message = "Condition not met";
            result.success = true;
            return result;
        }

        console.log(`Condition met for rule ${rule.id}! Executing action...`);

        // Execute the action based on new schema
        if (!action || !action.side || !action.ticker) {
            result.error = "Invalid action configuration";
            return result;
        }

        // Calculate quantity based on size configuration
        let quantity = 0;

        if (action.size.type === "shares") {
            quantity = Math.floor(action.size.value);
        } else if (action.size.type === "percent") {
            const percentValue = action.size.value;
            quantity = await calculateOrderQuantity(symbol, percentValue);
        } else if (action.size.type === "notional") {
            // Calculate shares from dollar amount
            const price = await getLatestPrice(symbol);
            quantity = Math.floor(action.size.value / price);
        }

        if (quantity <= 0) {
            result.error = "Calculated quantity is 0 or negative";
            return result;
        }

        // Check position for sell/close orders
        if (action.side === "sell" || action.side === "close") {
            const position = await getPosition(symbol);
            if (!position) {
                result.message = `No position to ${action.side} for ${symbol}`;
                result.success = true;
                return result;
            }
            quantity = Math.min(quantity, parseInt(position.qty));
        }

        // Map action.side to Alpaca's buy/sell
        const alpacaSide =
            action.side === "short" || action.side === "sell" ? "sell" : "buy";

        // Place the order with extended hours
        const order = await placeOrder({
            symbol: action.ticker,
            qty: quantity,
            side: alpacaSide,
            type: action.order?.type || "market",
            time_in_force:
                (action.order?.time_in_force?.toLowerCase() as any) || "day",
            extended_hours: true,
            limit_price: action.order?.limit || undefined,
        });

        result.executed = true;
        result.success = true;
        result.message = `${action.side.toUpperCase()} order placed for ${quantity} shares of ${symbol}`;
        result.orderDetails = order;

        // Store execution log
        await logExecution(rule.id, result);

        console.log(`Successfully executed rule ${rule.id}:`, result.message);

        return result;
        result.success = true;
        result.message = `${action.type.toUpperCase()} order placed for ${quantity} shares of ${symbol}`;
        result.orderDetails = order;

        // Store execution log
        await logExecution(rule.id, result);

        console.log(`Successfully executed rule ${rule.id}:`, result.message);

        return result;
    } catch (error: any) {
        result.error = error.message || "Unknown error";
        result.message = `Error executing rule: ${result.error}`;
        console.error(`Error executing rule ${rule.id}:`, error);

        // Store execution log with error
        await logExecution(rule.id, result);

        return result;
    }
}

async function logExecution(ruleId: string, result: ExecutionResult) {
    try {
        await supabase.from("rule_executions").insert({
            rule_id: ruleId,
            executed_at: new Date().toISOString(),
            condition_met: result.conditionMet,
            executed: result.executed,
            success: result.success,
            message: result.message,
            order_details: result.orderDetails || null,
            error: result.error || null,
        });
    } catch (error) {
        console.error("Error logging execution:", error);
    }
}

export async function executeAllActiveRules(
    userId?: string
): Promise<ExecutionResult[]> {
    try {
        let query = supabase.from("rules").select("*").eq("status", "active");

        if (userId) {
            query = query.eq("user_id", userId);
        }

        const { data: rules, error } = await query;

        if (error) {
            throw error;
        }

        if (!rules || rules.length === 0) {
            console.log("No active rules to execute");
            return [];
        }

        console.log(`Executing ${rules.length} active rules...`);

        // Execute rules sequentially to avoid rate limits
        const results: ExecutionResult[] = [];
        for (const rule of rules) {
            const result = await executeRule(rule);
            results.push(result);

            // Small delay between executions
            await new Promise((resolve) => setTimeout(resolve, 1000));
        }

        // Summary
        const executed = results.filter((r) => r.executed).length;
        const errors = results.filter((r) => r.error).length;
        console.log(
            `Execution complete: ${executed} orders placed, ${errors} errors`
        );

        return results;
    } catch (error) {
        console.error("Error executing rules:", error);
        throw error;
    }
}

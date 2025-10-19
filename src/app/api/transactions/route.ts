import { createClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { getOrders, getActivities } from "@/lib/alpaca";

export async function GET(request: Request) {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const { searchParams } = new URL(request.url);
        const type = searchParams.get("type") || "orders"; // 'orders' or 'activities'
        const limit = parseInt(searchParams.get("limit") || "50");

        if (type === "activities") {
            const activities = await getActivities({
                pageSize: limit,
            });

            return NextResponse.json({
                activities: activities.map((activity: any) => ({
                    id: activity.id,
                    activityType: activity.activity_type,
                    transactionTime: activity.transaction_time,
                    type: activity.type,
                    price: activity.price ? parseFloat(activity.price) : null,
                    qty: activity.qty ? parseFloat(activity.qty) : null,
                    side: activity.side,
                    symbol: activity.symbol,
                    leavesQty: activity.leaves_qty
                        ? parseFloat(activity.leaves_qty)
                        : null,
                    orderStatus: activity.order_status,
                    cumQty: activity.cum_qty
                        ? parseFloat(activity.cum_qty)
                        : null,
                })),
            });
        } else {
            const orders = await getOrders({
                status: "all",
                limit: limit,
            });

            return NextResponse.json({
                orders: orders.map((order: any) => ({
                    id: order.id,
                    clientOrderId: order.client_order_id,
                    createdAt: order.created_at,
                    updatedAt: order.updated_at,
                    submittedAt: order.submitted_at,
                    filledAt: order.filled_at,
                    expiredAt: order.expired_at,
                    canceledAt: order.canceled_at,
                    failedAt: order.failed_at,
                    replacedAt: order.replaced_at,
                    replacedBy: order.replaced_by,
                    replaces: order.replaces,
                    assetId: order.asset_id,
                    symbol: order.symbol,
                    assetClass: order.asset_class,
                    notional: order.notional,
                    qty: order.qty ? parseFloat(order.qty) : null,
                    filledQty: order.filled_qty
                        ? parseFloat(order.filled_qty)
                        : null,
                    filledAvgPrice: order.filled_avg_price
                        ? parseFloat(order.filled_avg_price)
                        : null,
                    orderClass: order.order_class,
                    orderType: order.order_type,
                    type: order.type,
                    side: order.side,
                    timeInForce: order.time_in_force,
                    limitPrice: order.limit_price
                        ? parseFloat(order.limit_price)
                        : null,
                    stopPrice: order.stop_price
                        ? parseFloat(order.stop_price)
                        : null,
                    status: order.status,
                    extendedHours: order.extended_hours,
                    legs: order.legs,
                    trailPercent: order.trail_percent,
                    trailPrice: order.trail_price,
                    hwm: order.hwm,
                })),
            });
        }
    } catch (error: any) {
        console.error("Error fetching transactions:", error);
        return NextResponse.json(
            { error: error.message || "Failed to fetch transactions" },
            { status: 500 }
        );
    }
}

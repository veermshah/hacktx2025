"use client";

import { useState, useEffect } from "react";
import type { User } from "@supabase/supabase-js";

interface Order {
    id: string;
    symbol: string;
    side: string;
    qty: number | null;
    filledQty: number | null;
    filledAvgPrice: number | null;
    orderType: string;
    status: string;
    submittedAt: string;
    filledAt: string | null;
    timeInForce: string;
}

interface Activity {
    id: string;
    activityType: string;
    transactionTime: string;
    type: string;
    price: number | null;
    qty: number | null;
    side: string;
    symbol: string;
    orderStatus: string;
}

interface TransactionsClientProps {
    user: User;
}

export default function TransactionsClient({ user }: TransactionsClientProps) {
    const [view, setView] = useState<"orders" | "activities">("orders");
    const [orders, setOrders] = useState<Order[]>([]);
    const [activities, setActivities] = useState<Activity[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, [view]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const response = await fetch(`/api/transactions?type=${view}`);
            if (response.ok) {
                const data = await response.json();
                if (view === "orders") {
                    setOrders(data.orders || []);
                } else {
                    setActivities(data.activities || []);
                }
            }
        } catch (error) {
            console.error("Error fetching transactions:", error);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateString: string | null) => {
        if (!dateString) return "-";
        return new Date(dateString).toLocaleString();
    };

    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case "filled":
                return "bg-green-100 text-green-800";
            case "partially_filled":
                return "bg-yellow-100 text-yellow-800";
            case "canceled":
            case "cancelled":
                return "bg-gray-100 text-gray-800";
            case "rejected":
            case "failed":
                return "bg-red-100 text-red-800";
            case "pending":
            case "new":
            case "accepted":
                return "bg-blue-100 text-blue-800";
            default:
                return "bg-gray-100 text-gray-800";
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-7xl mx-auto px-4">
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-gray-900 mb-2">
                        Transaction History
                    </h1>
                    <p className="text-gray-600">
                        View your paper trading orders and account activities
                    </p>
                </div>

                {/* View Toggle */}
                <div className="mb-6 flex gap-4">
                    <button
                        onClick={() => setView("orders")}
                        className={`px-6 py-3 rounded-xl font-semibold transition ${
                            view === "orders"
                                ? "bg-cyan-600 text-white shadow-lg"
                                : "bg-white text-gray-700 hover:bg-gray-100"
                        }`}
                    >
                        Orders
                    </button>
                    <button
                        onClick={() => setView("activities")}
                        className={`px-6 py-3 rounded-xl font-semibold transition ${
                            view === "activities"
                                ? "bg-cyan-600 text-white shadow-lg"
                                : "bg-white text-gray-700 hover:bg-gray-100"
                        }`}
                    >
                        Account Activities
                    </button>
                </div>

                {/* Content */}
                {loading ? (
                    <div className="text-center py-16">
                        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600"></div>
                        <p className="text-gray-500 mt-4">Loading...</p>
                    </div>
                ) : view === "orders" ? (
                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                        {orders.length === 0 ? (
                            <div className="text-center py-16">
                                <p className="text-gray-500 text-lg">
                                    No orders found
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-50 border-b border-gray-200">
                                        <tr>
                                            <th className="text-left py-4 px-6 font-semibold text-gray-700">
                                                Date
                                            </th>
                                            <th className="text-left py-4 px-6 font-semibold text-gray-700">
                                                Symbol
                                            </th>
                                            <th className="text-left py-4 px-6 font-semibold text-gray-700">
                                                Side
                                            </th>
                                            <th className="text-right py-4 px-6 font-semibold text-gray-700">
                                                Quantity
                                            </th>
                                            <th className="text-right py-4 px-6 font-semibold text-gray-700">
                                                Filled
                                            </th>
                                            <th className="text-right py-4 px-6 font-semibold text-gray-700">
                                                Avg Price
                                            </th>
                                            <th className="text-left py-4 px-6 font-semibold text-gray-700">
                                                Type
                                            </th>
                                            <th className="text-left py-4 px-6 font-semibold text-gray-700">
                                                Status
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {orders.map((order) => (
                                            <tr
                                                key={order.id}
                                                className="border-b border-gray-100 hover:bg-gray-50"
                                            >
                                                <td className="py-4 px-6 text-sm text-gray-600">
                                                    {formatDate(
                                                        order.submittedAt
                                                    )}
                                                </td>
                                                <td className="py-4 px-6 font-bold text-gray-900">
                                                    {order.symbol}
                                                </td>
                                                <td className="py-4 px-6">
                                                    <span
                                                        className={`px-3 py-1 rounded-full text-sm font-semibold ${
                                                            order.side === "buy"
                                                                ? "bg-green-100 text-green-800"
                                                                : "bg-red-100 text-red-800"
                                                        }`}
                                                    >
                                                        {order.side.toUpperCase()}
                                                    </span>
                                                </td>
                                                <td className="text-right py-4 px-6 text-gray-900">
                                                    {order.qty || "-"}
                                                </td>
                                                <td className="text-right py-4 px-6 text-gray-900">
                                                    {order.filledQty || "0"}
                                                </td>
                                                <td className="text-right py-4 px-6 text-gray-900">
                                                    {order.filledAvgPrice
                                                        ? `$${order.filledAvgPrice.toFixed(
                                                              2
                                                          )}`
                                                        : "-"}
                                                </td>
                                                <td className="py-4 px-6 text-sm text-gray-600">
                                                    {order.orderType}
                                                </td>
                                                <td className="py-4 px-6">
                                                    <span
                                                        className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(
                                                            order.status
                                                        )}`}
                                                    >
                                                        {order.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                        {activities.length === 0 ? (
                            <div className="text-center py-16">
                                <p className="text-gray-500 text-lg">
                                    No activities found
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-50 border-b border-gray-200">
                                        <tr>
                                            <th className="text-left py-4 px-6 font-semibold text-gray-700">
                                                Date
                                            </th>
                                            <th className="text-left py-4 px-6 font-semibold text-gray-700">
                                                Type
                                            </th>
                                            <th className="text-left py-4 px-6 font-semibold text-gray-700">
                                                Symbol
                                            </th>
                                            <th className="text-left py-4 px-6 font-semibold text-gray-700">
                                                Side
                                            </th>
                                            <th className="text-right py-4 px-6 font-semibold text-gray-700">
                                                Quantity
                                            </th>
                                            <th className="text-right py-4 px-6 font-semibold text-gray-700">
                                                Price
                                            </th>
                                            <th className="text-left py-4 px-6 font-semibold text-gray-700">
                                                Status
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {activities.map((activity) => (
                                            <tr
                                                key={activity.id}
                                                className="border-b border-gray-100 hover:bg-gray-50"
                                            >
                                                <td className="py-4 px-6 text-sm text-gray-600">
                                                    {formatDate(
                                                        activity.transactionTime
                                                    )}
                                                </td>
                                                <td className="py-4 px-6 text-sm text-gray-900">
                                                    {activity.activityType}
                                                </td>
                                                <td className="py-4 px-6 font-bold text-gray-900">
                                                    {activity.symbol || "-"}
                                                </td>
                                                <td className="py-4 px-6">
                                                    {activity.side ? (
                                                        <span
                                                            className={`px-3 py-1 rounded-full text-sm font-semibold ${
                                                                activity.side ===
                                                                "buy"
                                                                    ? "bg-green-100 text-green-800"
                                                                    : "bg-red-100 text-red-800"
                                                            }`}
                                                        >
                                                            {activity.side.toUpperCase()}
                                                        </span>
                                                    ) : (
                                                        "-"
                                                    )}
                                                </td>
                                                <td className="text-right py-4 px-6 text-gray-900">
                                                    {activity.qty || "-"}
                                                </td>
                                                <td className="text-right py-4 px-6 text-gray-900">
                                                    {activity.price
                                                        ? `$${activity.price.toFixed(
                                                              2
                                                          )}`
                                                        : "-"}
                                                </td>
                                                <td className="py-4 px-6">
                                                    <span
                                                        className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(
                                                            activity.orderStatus ||
                                                                "completed"
                                                        )}`}
                                                    >
                                                        {activity.orderStatus ||
                                                            "completed"}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase-client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";

interface Position {
    symbol: string;
    qty: number;
    avgEntryPrice: number;
    currentPrice: number;
    marketValue: number;
    costBasis: number;
    unrealizedPL: number;
    unrealizedPLPC: number;
    side: string;
}

interface AccountData {
    equity: number;
    cash: number;
    buyingPower: number;
    portfolioValue: number;
    daytradeCount: number;
    patternDayTrader: boolean;
    tradingBlocked: boolean;
    accountBlocked: boolean;
    status: string;
}

interface RuleExecutionResult {
    ruleId: string;
    ruleName: string;
    executed: boolean;
    result?: any;
    reason?: string;
}

interface DashboardClientProps {
    user: User;
}

export default function DashboardClient({ user }: DashboardClientProps) {
    const [accountData, setAccountData] = useState<AccountData | null>(null);
    const [positions, setPositions] = useState<Position[]>([]);
    const [loadingAccount, setLoadingAccount] = useState(true);
    const [ruleEngineResults, setRuleEngineResults] = useState<RuleExecutionResult[] | null>(null);
    const [runningRules, setRunningRules] = useState(false);
    const router = useRouter();
    const supabase = createClient();

    useEffect(() => {
        fetchAccountData();
    }, []);

    const fetchAccountData = async () => {
        setLoadingAccount(true);
        try {
            const response = await fetch("/api/account");
            if (response.ok) {
                const data = await response.json();
                setAccountData(data.account);
                setPositions(data.positions);
            }
        } catch (error) {
            console.error("Error fetching account data:", error);
        } finally {
            setLoadingAccount(false);
        }
    };

    const runRuleEngine = async () => {
        setRunningRules(true);
        setRuleEngineResults(null);
        try {
            const response = await fetch("/api/run-rule-engine", {
                method: "POST",
            });
            if (response.ok) {
                const data = await response.json();
                setRuleEngineResults(data.results || []);
            } else {
                console.error("Failed to run rule engine");
            }
        } catch (error) {
            console.error("Error running rule engine:", error);
        } finally {
            setRunningRules(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 py-8">
                <div className="mb-8 flex justify-between items-center">
                    <div>
                        <h1 className="text-4xl font-bold text-gray-900 mb-2">
                            Trading Dashboard
                        </h1>
                        <p className="text-gray-600">
                            Paper Trading Account Overview
                        </p>
                    </div>
                    <div className="flex gap-4">
                        <Link href="/create-rule">
                            <button className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg transition flex items-center gap-2">
                                <svg
                                    className="w-5 h-5"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 4v16m8-8H4"
                                    />
                                </svg>
                                Create New Rule
                            </button>
                        </Link>
                        <button
                            onClick={runRuleEngine}
                            disabled={runningRules}
                            className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg transition flex items-center gap-2 disabled:opacity-50"
                        >
                            <svg
                                className={`w-5 h-5 ${
                                    runningRules ? "animate-spin" : ""
                                }`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M13 10V3L4 14h7v7l9-11h-7z"
                                />
                            </svg>
                            {runningRules ? "Running Rules..." : "Run Rule Engine"}
                        </button>
                        <button
                            onClick={fetchAccountData}
                            disabled={loadingAccount}
                            className="bg-white hover:bg-gray-100 text-gray-700 px-6 py-3 rounded-xl font-semibold border border-gray-300 transition flex items-center gap-2"
                        >
                            <svg
                                className={`w-5 h-5 ${
                                    loadingAccount ? "animate-spin" : ""
                                }`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                />
                            </svg>
                            Refresh
                        </button>
                    </div>
                </div>

                {/* Account Overview */}
                <div className="mb-8">
                    {loadingAccount ? (
                        <div className="flex justify-center py-12">
                            <svg
                                className="animate-spin h-12 w-12 text-cyan-600"
                                viewBox="0 0 24 24"
                            >
                                <circle
                                    className="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                    fill="none"
                                />
                                <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                />
                            </svg>
                        </div>
                    ) : accountData ? (
                        <>
                            <h2 className="text-2xl font-bold text-gray-800 mb-4">
                                Account Overview
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                                <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-lg">
                                    <h3 className="text-sm font-medium opacity-90 mb-2">
                                        Portfolio Value
                                    </h3>
                                    <p className="text-3xl font-bold">
                                        $
                                        {accountData.portfolioValue.toLocaleString(
                                            "en-US",
                                            {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            }
                                        )}
                                    </p>
                                </div>
                                <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 text-white shadow-lg">
                                    <h3 className="text-sm font-medium opacity-90 mb-2">
                                        Cash
                                    </h3>
                                    <p className="text-3xl font-bold">
                                        $
                                        {accountData.cash.toLocaleString(
                                            "en-US",
                                            {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            }
                                        )}
                                    </p>
                                </div>
                                <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
                                    <h3 className="text-sm font-medium opacity-90 mb-2">
                                        Buying Power
                                    </h3>
                                    <p className="text-3xl font-bold">
                                        $
                                        {accountData.buyingPower.toLocaleString(
                                            "en-US",
                                            {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            }
                                        )}
                                    </p>
                                </div>
                                <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-6 text-white shadow-lg">
                                    <h3 className="text-sm font-medium opacity-90 mb-2">
                                        Equity
                                    </h3>
                                    <p className="text-3xl font-bold">
                                        $
                                        {accountData.equity.toLocaleString(
                                            "en-US",
                                            {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            }
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Positions Table */}
                            {positions.length > 0 ? (
                                <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100 mb-8">
                                    <h2 className="text-2xl font-bold text-gray-800 mb-4">
                                        Current Positions
                                    </h2>
                                    <div className="overflow-x-auto">
                                        <table className="w-full">
                                            <thead>
                                                <tr className="border-b border-gray-200">
                                                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                                                        Symbol
                                                    </th>
                                                    <th className="text-right py-3 px-4 font-semibold text-gray-700">
                                                        Qty
                                                    </th>
                                                    <th className="text-right py-3 px-4 font-semibold text-gray-700">
                                                        Avg Entry
                                                    </th>
                                                    <th className="text-right py-3 px-4 font-semibold text-gray-700">
                                                        Current Price
                                                    </th>
                                                    <th className="text-right py-3 px-4 font-semibold text-gray-700">
                                                        Market Value
                                                    </th>
                                                    <th className="text-right py-3 px-4 font-semibold text-gray-700">
                                                        P/L
                                                    </th>
                                                    <th className="text-right py-3 px-4 font-semibold text-gray-700">
                                                        P/L %
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {positions.map((position) => (
                                                    <tr
                                                        key={position.symbol}
                                                        className="border-b border-gray-100 hover:bg-gray-50"
                                                    >
                                                        <td className="py-3 px-4 font-semibold text-gray-900">
                                                            {position.symbol}
                                                        </td>
                                                        <td className="text-right py-3 px-4 text-gray-700">
                                                            {position.qty}
                                                        </td>
                                                        <td className="text-right py-3 px-4 text-gray-700">
                                                            $
                                                            {position.avgEntryPrice.toFixed(
                                                                2
                                                            )}
                                                        </td>
                                                        <td className="text-right py-3 px-4 text-gray-700">
                                                            $
                                                            {position.currentPrice.toFixed(
                                                                2
                                                            )}
                                                        </td>
                                                        <td className="text-right py-3 px-4 text-gray-700">
                                                            $
                                                            {position.marketValue.toFixed(
                                                                2
                                                            )}
                                                        </td>
                                                        <td
                                                            className={`text-right py-3 px-4 font-semibold ${
                                                                position.unrealizedPL >=
                                                                0
                                                                    ? "text-green-600"
                                                                    : "text-red-600"
                                                            }`}
                                                        >
                                                            {position.unrealizedPL >=
                                                            0
                                                                ? "+"
                                                                : ""}
                                                            $
                                                            {position.unrealizedPL.toFixed(
                                                                2
                                                            )}
                                                        </td>
                                                        <td
                                                            className={`text-right py-3 px-4 font-semibold ${
                                                                position.unrealizedPLPC >=
                                                                0
                                                                    ? "text-green-600"
                                                                    : "text-red-600"
                                                            }`}
                                                        >
                                                            {position.unrealizedPLPC >=
                                                            0
                                                                ? "+"
                                                                : ""}
                                                            {(
                                                                position.unrealizedPLPC *
                                                                100
                                                            ).toFixed(2)}
                                                            %
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100 mb-8">
                                    <h2 className="text-2xl font-bold text-gray-800 mb-4">
                                        Current Positions
                                    </h2>
                                    <div className="text-center py-12">
                                        <svg
                                            className="w-16 h-16 mx-auto mb-4 text-gray-300"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                            />
                                        </svg>
                                        <p className="text-gray-600 font-semibold">
                                            No positions yet
                                        </p>
                                        <p className="text-gray-500 text-sm mt-2">
                                            Create trading rules to start
                                            building your portfolio
                                        </p>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6 text-yellow-800">
                            <p className="font-semibold">
                                Unable to load account data
                            </p>
                            <p className="text-sm mt-1">
                                Please check your Alpaca API credentials in
                                .env.local
                            </p>
                        </div>
                    )}
                </div>

                {/* Market Chart */}
                <div className="mb-8 bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
                    <h2 className="text-2xl font-bold text-gray-800 mb-4">
                        Market Overview
                    </h2>
                    <div className="h-96 flex items-center justify-center bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl border-2 border-dashed border-gray-300">
                        <div className="text-center">
                            <svg
                                className="w-16 h-16 mx-auto mb-4 text-gray-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                                />
                            </svg>
                            <p className="text-gray-600 text-lg font-semibold">
                                Market Chart Coming Soon
                            </p>
                            <p className="text-gray-500 text-sm mt-2">
                                SPY & Portfolio Performance
                            </p>
                        </div>
                    </div>
                </div>

                {/* Rule Engine Results */}
                {ruleEngineResults && (
                    <div className="mb-8 bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
                        <h2 className="text-2xl font-bold text-gray-800 mb-4">
                            Rule Engine Results
                        </h2>
                        <div className="space-y-4">
                            {ruleEngineResults.map((result, index) => (
                                <div
                                    key={index}
                                    className={`border rounded-xl p-6 ${
                                        result.executed
                                            ? "border-green-200 bg-green-50"
                                            : "border-gray-200 bg-gray-50"
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <h3 className="text-lg font-bold text-gray-900">
                                            {result.ruleName}
                                        </h3>
                                        <span
                                            className={`px-3 py-1 rounded-full text-sm font-semibold ${
                                                result.executed
                                                    ? "bg-green-100 text-green-800"
                                                    : "bg-gray-100 text-gray-800"
                                            }`}
                                        >
                                            {result.executed ? "Executed" : "Skipped"}
                                        </span>
                                    </div>
                                    {result.executed ? (
                                        <div className="bg-white rounded-lg p-4 border border-green-200">
                                            <p className="text-green-800 font-semibold">
                                                Action Taken:
                                            </p>
                                            <pre className="text-sm text-green-700 mt-2 whitespace-pre-wrap">
                                                {JSON.stringify(result.result, null, 2)}
                                            </pre>
                                        </div>
                                    ) : (
                                        <div className="bg-white rounded-lg p-4 border border-gray-200">
                                            <p className="text-gray-600">
                                                Reason: {result.reason}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Position News */}
                {positions.length > 0 && (
                    <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
                        <h2 className="text-2xl font-bold text-gray-800 mb-4">
                            News & Updates
                        </h2>
                        <div className="space-y-4">
                            {positions.map((position) => (
                                <div
                                    key={position.symbol}
                                    className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition"
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <h3 className="text-lg font-bold text-gray-900">
                                            {position.symbol}
                                        </h3>
                                        <span className="text-sm text-gray-500">
                                            Latest News
                                        </span>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                                        <p className="text-gray-600 text-sm italic">
                                            News feed coming soon for{" "}
                                            {position.symbol}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

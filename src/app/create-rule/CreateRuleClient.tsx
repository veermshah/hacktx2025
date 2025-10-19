"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-client";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";

interface Rule {
    id: string;
    user_id: string;
    rule: any;
    status: string;
    created_at: string;
}

interface CreateRuleClientProps {
    user: User;
    initialRules: Rule[];
}

interface ChatMessage {
    role: "user" | "model";
    content: string;
}

interface GatheredInfo {
    [key: string]: any;
}

export default function CreateRuleClient({
    user,
    initialRules,
}: CreateRuleClientProps) {
    const [rules, setRules] = useState<Rule[]>(initialRules);
    const [prompt, setPrompt] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [executing, setExecuting] = useState(false);
    const [previewRule, setPreviewRule] = useState<any | null>(null);
    const [conversationMode, setConversationMode] = useState(false);
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    const [gatheredInfo, setGatheredInfo] = useState<GatheredInfo>({});
    const [expandedRules, setExpandedRules] = useState<Set<string>>(new Set());
    const router = useRouter();
    const supabase = createClient();

    const examplePrompts = [
        "Buy TSLA when Elon Musk tweets positively about Tesla",
        "Sell SPY if VIX goes above 30",
        "Buy AAPL when RSI drops below 30 and price is above 200-day MA",
        "Alert me when Bitcoin crosses $100,000",
    ];

    const createRuleFromPrompt = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!prompt.trim()) return;

        setLoading(true);
        setError(null);
        setPreviewRule(null);

        // Start conversational mode
        setConversationMode(true);
        const userMessage = prompt.trim();
        setChatHistory([{ role: "user", content: userMessage }]);
        setPrompt("");

        try {
            const response = await fetch("/api/parse-conversational", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    message: userMessage,
                    history: [],
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Failed to parse rule");
            }

            const { response: aiResponse } = await response.json();

            if (aiResponse.ready) {
                // Rule is complete, show preview
                setPreviewRule({
                    user_id: user.id,
                    rule: aiResponse.rule,
                    status: "active",
                    created_at: new Date().toISOString(),
                });
                setConversationMode(false);
                setChatHistory([]);
            } else {
                // Continue conversation
                setChatHistory((prev) => [
                    ...prev,
                    {
                        role: "model",
                        content: aiResponse.question,
                    },
                ]);
                if (aiResponse.gathered) {
                    setGatheredInfo(aiResponse.gathered);
                }
            }
        } catch (error: any) {
            console.error("Error parsing rule:", error);
            setError(
                error.message || "Failed to parse rule. Please try again."
            );
            setConversationMode(false);
            setChatHistory([]);
        } finally {
            setLoading(false);
        }
    };

    const continueConversation = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!prompt.trim()) return;

        setLoading(true);
        setError(null);

        const userMessage = prompt.trim();
        const updatedHistory = [
            ...chatHistory,
            { role: "user" as const, content: userMessage },
        ];
        setChatHistory(updatedHistory);
        setPrompt("");

        try {
            const response = await fetch("/api/parse-conversational", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    message: userMessage,
                    history: chatHistory,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(
                    errorData.error || "Failed to process response"
                );
            }

            const { response: aiResponse } = await response.json();

            if (aiResponse.ready) {
                // Rule is complete, show preview
                setPreviewRule({
                    id: Date.now().toString(),
                    user_id: user.id,
                    rule: aiResponse.rule,
                    status: "active",
                    created_at: new Date().toISOString(),
                });
                setConversationMode(false);
                setChatHistory([]);
                setGatheredInfo({});
            } else {
                // Continue conversation
                setChatHistory((prev) => [
                    ...prev,
                    {
                        role: "model",
                        content: aiResponse.question,
                    },
                ]);
                if (aiResponse.gathered) {
                    setGatheredInfo(aiResponse.gathered);
                }
            }
        } catch (error: any) {
            console.error("Error in conversation:", error);
            setError(
                error.message || "Failed to process response. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const confirmAndCreateRule = async () => {
        if (!previewRule) return;

        try {
            // Insert rule into Supabase
            const { data, error } = await supabase
                .from("rules")
                .insert({
                    user_id: previewRule.user_id,
                    rule: previewRule.rule,
                    status: previewRule.status,
                })
                .select()
                .single();

            if (error) throw error;

            setRules([data, ...rules]);
            setPrompt("");
            setPreviewRule(null);
            router.refresh();
        } catch (error: any) {
            console.error("Error creating rule:", error);
            setError(error.message || "Failed to create rule.");
        }
    };

    const cancelPreview = () => {
        setPreviewRule(null);
    };

    const cancelConversation = () => {
        setConversationMode(false);
        setChatHistory([]);
        setGatheredInfo({});
        setPrompt("");
    };

    const toggleRuleExpanded = (ruleId: string) => {
        setExpandedRules((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(ruleId)) {
                newSet.delete(ruleId);
            } else {
                newSet.add(ruleId);
            }
            return newSet;
        });
    };

    const toggleRuleStatus = async (ruleId: string, currentStatus: string) => {
        const newStatus = currentStatus === "active" ? "inactive" : "active";

        try {
            const { error } = await supabase
                .from("rules")
                .update({ status: newStatus })
                .eq("id", ruleId);

            if (error) throw error;

            setRules(
                rules.map((r) =>
                    r.id === ruleId ? { ...r, status: newStatus } : r
                )
            );
            router.refresh();
        } catch (error: any) {
            console.error("Error updating rule:", error);
            alert("Failed to update rule status");
        }
    };

    const deleteRule = async (ruleId: string) => {
        if (!confirm("Are you sure you want to delete this rule?")) return;

        try {
            const { error } = await supabase
                .from("rules")
                .delete()
                .eq("id", ruleId);

            if (error) throw error;

            setRules(rules.filter((r) => r.id !== ruleId));
            router.refresh();
        } catch (error: any) {
            console.error("Error deleting rule:", error);
            alert("Failed to delete rule");
        }
    };

    const executeRulesNow = async () => {
        if (
            !confirm(
                "Execute all active rules now? This will place real orders in your paper trading account."
            )
        ) {
            return;
        }

        setExecuting(true);
        try {
            const response = await fetch("/api/execute", {
                method: "POST",
            });

            if (!response.ok) {
                throw new Error("Failed to execute rules");
            }

            const { summary } = await response.json();

            alert(
                `Execution complete!\n\n` +
                    `Total rules: ${summary.total}\n` +
                    `Conditions met: ${summary.conditionsMet}\n` +
                    `Trades placed: ${summary.executed}\n` +
                    `Errors: ${summary.errors}`
            );

            router.refresh();
        } catch (error: any) {
            console.error("Error executing rules:", error);
            alert("Failed to execute rules: " + error.message);
        } finally {
            setExecuting(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 px-4 md:px-8">
            <div className="w-full py-8">
                {/* Hero Section */}
                <div className="mb-12 text-center">
                    <h2 className="text-5xl font-bold mb-4 text-gray-900">
                        Create Trading Rules with AI
                    </h2>
                    <p className="text-xl text-gray-600 mb-8">
                        Describe your trading strategy in plain English, we'll
                        handle the rest
                    </p>

                    {/* Main Rule Creator */}
                    <div className="max-w-4xl mx-auto">
                        {!conversationMode && !previewRule && (
                            <>
                                <form
                                    onSubmit={createRuleFromPrompt}
                                    className="mb-6"
                                >
                                    <div className="relative">
                                        <textarea
                                            value={prompt}
                                            onChange={(e) =>
                                                setPrompt(e.target.value)
                                            }
                                            placeholder="e.g., Buy TSLA when Elon Musk posts a positive tweet about Tesla..."
                                            className="w-full px-6 py-4 text-lg border-2 border-gray-300 rounded-2xl focus:border-cyan-400 focus:outline-none resize-none shadow-lg"
                                            rows={3}
                                            disabled={loading}
                                        />
                                        <button
                                            type="submit"
                                            disabled={loading || !prompt.trim()}
                                            className="absolute bottom-4 right-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white px-8 py-3 rounded-xl font-semibold hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {loading ? (
                                                <span className="flex items-center gap-2">
                                                    <svg
                                                        className="animate-spin h-5 w-5"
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
                                                    Creating...
                                                </span>
                                            ) : (
                                                "Create Rule"
                                            )}
                                        </button>
                                    </div>
                                </form>

                                {error && (
                                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
                                        <p className="font-semibold">Error:</p>
                                        <p>{error}</p>
                                    </div>
                                )}

                                {/* Example Prompts */}
                                <div className="flex flex-wrap gap-3 justify-center">
                                    <span className="text-sm text-gray-500">
                                        Try:
                                    </span>
                                    {examplePrompts.map((example, i) => (
                                        <button
                                            key={i}
                                            onClick={() => setPrompt(example)}
                                            className="text-sm bg-white border border-gray-200 hover:border-cyan-400 px-4 py-2 rounded-full transition hover:shadow-md"
                                            disabled={loading}
                                        >
                                            {example}
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}

                        {/* Conversation Mode */}
                        {conversationMode && (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                {/* Chat Section - Left */}
                                <div className="bg-white rounded-2xl shadow-xl p-6">
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-2xl font-bold text-gray-900">
                                            Rule Builder
                                        </h3>
                                        <button
                                            onClick={cancelConversation}
                                            className="text-gray-400 hover:text-gray-600 text-xl"
                                        >
                                            ✕
                                        </button>
                                    </div>

                                    {/* Chat History */}
                                    <div className="space-y-3 mb-4 max-h-96 overflow-y-auto">
                                        {chatHistory.map((msg, idx) => (
                                            <div
                                                key={idx}
                                                className={`flex ${
                                                    msg.role === "user"
                                                        ? "justify-end"
                                                        : "justify-start"
                                                }`}
                                            >
                                                <div
                                                    className={`max-w-[85%] px-4 py-2.5 rounded-2xl ${
                                                        msg.role === "user"
                                                            ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white"
                                                            : "bg-gray-100 text-gray-800 border border-gray-200"
                                                    }`}
                                                >
                                                    <p className="text-sm leading-relaxed">
                                                        {msg.content}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Input for next message */}
                                    <form
                                        onSubmit={continueConversation}
                                        className="mt-4"
                                    >
                                        <div className="relative">
                                            <input
                                                type="text"
                                                value={prompt}
                                                onChange={(e) =>
                                                    setPrompt(e.target.value)
                                                }
                                                placeholder="Type your response..."
                                                className="w-full px-4 py-3 pr-20 border-2 border-gray-200 rounded-xl focus:border-blue-400 focus:outline-none transition"
                                                disabled={loading}
                                                autoFocus
                                            />
                                            <button
                                                type="submit"
                                                disabled={
                                                    loading || !prompt.trim()
                                                }
                                                className="absolute right-2 top-1/2 -translate-y-1/2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {loading ? "..." : "→"}
                                            </button>
                                        </div>
                                    </form>
                                </div>

                                {/* Live Preview - Right */}
                                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl shadow-xl p-6 border border-gray-200">
                                    <h3 className="text-xl font-bold text-gray-900 mb-4">
                                        Rule Preview
                                    </h3>

                                    {Object.keys(gatheredInfo).length === 0 ? (
                                        <div className="text-center py-12 text-gray-400">
                                            <svg
                                                className="w-16 h-16 mx-auto mb-3 opacity-50"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={1.5}
                                                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                                />
                                            </svg>
                                            <p className="text-sm">
                                                Details will appear here as you
                                                answer questions
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {gatheredInfo.ticker && (
                                                <div className="bg-white rounded-lg p-3 border border-gray-200">
                                                    <div className="text-xs font-medium text-gray-500 mb-1">
                                                        Asset
                                                    </div>
                                                    <div className="text-lg font-bold text-gray-900">
                                                        {gatheredInfo.ticker}
                                                    </div>
                                                </div>
                                            )}

                                            {gatheredInfo.action && (
                                                <div className="bg-white rounded-lg p-3 border border-gray-200">
                                                    <div className="text-xs font-medium text-gray-500 mb-1">
                                                        Action
                                                    </div>
                                                    <div className="text-lg font-semibold text-blue-600 uppercase">
                                                        {gatheredInfo.action}
                                                    </div>
                                                </div>
                                            )}

                                            {gatheredInfo.trigger_type && (
                                                <div className="bg-white rounded-lg p-3 border border-gray-200">
                                                    <div className="text-xs font-medium text-gray-500 mb-1">
                                                        Trigger Type
                                                    </div>
                                                    <div className="text-sm text-gray-900 capitalize">
                                                        {
                                                            gatheredInfo.trigger_type
                                                        }
                                                    </div>
                                                </div>
                                            )}

                                            {gatheredInfo.indicator && (
                                                <div className="bg-white rounded-lg p-3 border border-gray-200">
                                                    <div className="text-xs font-medium text-gray-500 mb-1">
                                                        Indicator
                                                    </div>
                                                    <div className="text-sm text-gray-900">
                                                        {gatheredInfo.indicator}
                                                    </div>
                                                </div>
                                            )}

                                            {gatheredInfo.operator &&
                                                gatheredInfo.threshold && (
                                                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                                                        <div className="text-xs font-medium text-gray-500 mb-1">
                                                            Condition
                                                        </div>
                                                        <div className="text-sm text-gray-900">
                                                            {
                                                                gatheredInfo.operator
                                                            }{" "}
                                                            {
                                                                gatheredInfo.threshold
                                                            }
                                                        </div>
                                                    </div>
                                                )}

                                            {(gatheredInfo.quantity ||
                                                gatheredInfo.quantity_type) && (
                                                <div className="bg-white rounded-lg p-3 border border-gray-200">
                                                    <div className="text-xs font-medium text-gray-500 mb-1">
                                                        Size
                                                    </div>
                                                    <div className="text-sm text-gray-900">
                                                        {gatheredInfo.quantity &&
                                                            `${gatheredInfo.quantity} `}
                                                        {gatheredInfo.quantity_type &&
                                                            gatheredInfo.quantity_type}
                                                    </div>
                                                </div>
                                            )}

                                            {gatheredInfo.order_type && (
                                                <div className="bg-white rounded-lg p-3 border border-gray-200">
                                                    <div className="text-xs font-medium text-gray-500 mb-1">
                                                        Order Type
                                                    </div>
                                                    <div className="text-sm text-gray-900 capitalize">
                                                        {
                                                            gatheredInfo.order_type
                                                        }
                                                    </div>
                                                </div>
                                            )}

                                            {/* Show any other gathered fields */}
                                            {Object.entries(gatheredInfo)
                                                .filter(
                                                    ([key]) =>
                                                        ![
                                                            "ticker",
                                                            "action",
                                                            "trigger_type",
                                                            "indicator",
                                                            "operator",
                                                            "threshold",
                                                            "quantity",
                                                            "quantity_type",
                                                            "order_type",
                                                        ].includes(key)
                                                )
                                                .map(([key, value]) => (
                                                    <div
                                                        key={key}
                                                        className="bg-white rounded-lg p-3 border border-gray-200"
                                                    >
                                                        <div className="text-xs font-medium text-gray-500 mb-1 capitalize">
                                                            {key.replace(
                                                                /_/g,
                                                                " "
                                                            )}
                                                        </div>
                                                        <div className="text-sm text-gray-900">
                                                            {String(value)}
                                                        </div>
                                                    </div>
                                                ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Rule Preview - Final */}
                        {previewRule && (
                            <div className="bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden">
                                {/* Header */}
                                <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-2xl font-bold text-white">
                                            Final Review
                                        </h3>
                                        <span className="bg-white/20 backdrop-blur text-white px-3 py-1 rounded-full text-sm font-medium">
                                            {Math.round(
                                                (previewRule.rule.confidence ||
                                                    0.85) * 100
                                            )}
                                            % Confidence
                                        </span>
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="p-6 space-y-4">
                                    {/* Summary Card */}
                                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-4 border border-gray-200">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="text-xs font-medium text-gray-500 mb-1">
                                                    Action
                                                </div>
                                                <div className="text-2xl font-bold text-gray-900 uppercase">
                                                    {previewRule.rule.action
                                                        ?.side || "buy"}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-xs font-medium text-gray-500 mb-1">
                                                    Asset
                                                </div>
                                                <div className="text-2xl font-bold text-blue-600">
                                                    {
                                                        previewRule.rule.action
                                                            ?.ticker
                                                    }
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        {/* Trigger */}
                                        <div className="bg-blue-50/50 rounded-lg p-3 border border-blue-100">
                                            <div className="text-xs font-semibold text-blue-900 mb-1.5">
                                                TRIGGER
                                            </div>
                                            <div className="text-sm text-blue-800 capitalize">
                                                {previewRule.rule.trigger
                                                    ?.type || "indicator"}
                                            </div>
                                            {previewRule.rule.trigger
                                                ?.source && (
                                                <div className="text-xs text-blue-600 mt-1">
                                                    {
                                                        previewRule.rule.trigger
                                                            .source
                                                    }
                                                </div>
                                            )}
                                        </div>

                                        {/* Condition */}
                                        <div className="bg-purple-50/50 rounded-lg p-3 border border-purple-100">
                                            <div className="text-xs font-semibold text-purple-900 mb-1.5">
                                                CONDITION
                                            </div>
                                            {previewRule.rule.trigger
                                                ?.signal && (
                                                <div className="space-y-1">
                                                    {(Array.isArray(
                                                        previewRule.rule.trigger
                                                            .signal
                                                    )
                                                        ? previewRule.rule
                                                              .trigger.signal
                                                        : [
                                                              previewRule.rule
                                                                  .trigger
                                                                  .signal,
                                                          ]
                                                    ).map(
                                                        (
                                                            signal: any,
                                                            idx: number
                                                        ) => (
                                                            <div
                                                                key={idx}
                                                                className="text-sm text-purple-800"
                                                            >
                                                                {signal
                                                                    .indicator
                                                                    ?.name && (
                                                                    <span className="font-medium">
                                                                        {
                                                                            signal
                                                                                .indicator
                                                                                .name
                                                                        }{" "}
                                                                    </span>
                                                                )}
                                                                {
                                                                    signal.operator
                                                                }{" "}
                                                                {
                                                                    signal.threshold
                                                                }
                                                            </div>
                                                        )
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Size */}
                                        <div className="bg-green-50/50 rounded-lg p-3 border border-green-100">
                                            <div className="text-xs font-semibold text-green-900 mb-1.5">
                                                SIZE
                                            </div>
                                            <div className="text-sm text-green-800 font-medium">
                                                {
                                                    previewRule.rule.action
                                                        ?.size?.value
                                                }{" "}
                                                {previewRule.rule.action?.size
                                                    ?.type === "shares" &&
                                                    "shares"}
                                                {previewRule.rule.action?.size
                                                    ?.type === "percent" &&
                                                    "% portfolio"}
                                                {previewRule.rule.action?.size
                                                    ?.type === "notional" &&
                                                    "USD"}
                                            </div>
                                        </div>

                                        {/* Order Type */}
                                        <div className="bg-orange-50/50 rounded-lg p-3 border border-orange-100">
                                            <div className="text-xs font-semibold text-orange-900 mb-1.5">
                                                ORDER
                                            </div>
                                            <div className="text-sm text-orange-800 capitalize font-medium">
                                                {previewRule.rule.action?.order
                                                    ?.type || "market"}
                                            </div>
                                            <div className="text-xs text-orange-600 uppercase">
                                                {previewRule.rule.action?.order
                                                    ?.time_in_force || "day"}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Risk Management */}
                                    {previewRule.rule.risk &&
                                        Object.keys(previewRule.rule.risk)
                                            .length > 0 && (
                                            <div className="bg-yellow-50/50 rounded-lg p-4 border border-yellow-100">
                                                <div className="text-xs font-semibold text-yellow-900 mb-2">
                                                    RISK MANAGEMENT
                                                </div>
                                                <div className="grid grid-cols-2 gap-2 text-xs text-yellow-800">
                                                    {previewRule.rule.risk
                                                        .max_allocation_pct && (
                                                        <div>
                                                            <span className="font-medium">
                                                                Max Allocation:
                                                            </span>{" "}
                                                            {
                                                                previewRule.rule
                                                                    .risk
                                                                    .max_allocation_pct
                                                            }
                                                            %
                                                        </div>
                                                    )}
                                                    {previewRule.rule.risk
                                                        .stop_loss_pct && (
                                                        <div>
                                                            <span className="font-medium">
                                                                Stop Loss:
                                                            </span>{" "}
                                                            {
                                                                previewRule.rule
                                                                    .risk
                                                                    .stop_loss_pct
                                                            }
                                                            %
                                                        </div>
                                                    )}
                                                    {previewRule.rule.risk
                                                        .take_profit_pct && (
                                                        <div>
                                                            <span className="font-medium">
                                                                Take Profit:
                                                            </span>{" "}
                                                            {
                                                                previewRule.rule
                                                                    .risk
                                                                    .take_profit_pct
                                                            }
                                                            %
                                                        </div>
                                                    )}
                                                    {previewRule.rule.risk
                                                        .trailing_stop_pct && (
                                                        <div>
                                                            <span className="font-medium">
                                                                Trailing Stop:
                                                            </span>{" "}
                                                            {
                                                                previewRule.rule
                                                                    .risk
                                                                    .trailing_stop_pct
                                                            }
                                                            %
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                </div>

                                {/* Action Buttons */}
                                <div className="px-6 pb-6 flex gap-3">
                                    <button
                                        onClick={confirmAndCreateRule}
                                        className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all"
                                    >
                                        Create Rule
                                    </button>
                                    <button
                                        onClick={cancelPreview}
                                        className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-all"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Stats Dashboard */}
                <div className="mb-8">
                    <h2 className="text-2xl font-bold text-gray-800 mb-4">
                        Trading Rules Stats
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                            <h3 className="text-gray-500 text-sm font-medium mb-2">
                                Total Rules
                            </h3>
                            <p className="text-4xl font-bold text-gray-800">
                                {rules.length}
                            </p>
                        </div>
                        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                            <h3 className="text-gray-500 text-sm font-medium mb-2">
                                Active
                            </h3>
                            <p className="text-4xl font-bold text-green-600">
                                {
                                    rules.filter((r) => r.status === "active")
                                        .length
                                }
                            </p>
                        </div>
                        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                            <h3 className="text-gray-500 text-sm font-medium mb-2">
                                Inactive
                            </h3>
                            <p className="text-4xl font-bold text-gray-600">
                                {
                                    rules.filter((r) => r.status !== "active")
                                        .length
                                }
                            </p>
                        </div>
                        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                            <h3 className="text-gray-500 text-sm font-medium mb-2">
                                Triggered
                            </h3>
                            <p className="text-4xl font-bold text-yellow-600">
                                0
                            </p>
                        </div>
                    </div>
                </div>

                {/* Rules List */}
                <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-3xl font-bold text-gray-800">
                            Your Trading Rules
                        </h2>
                        <button
                            onClick={executeRulesNow}
                            disabled={executing || rules.length === 0}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                            {executing ? (
                                <>
                                    <svg
                                        className="animate-spin h-5 w-5"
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
                                    Executing...
                                </>
                            ) : (
                                <>▶️ Execute All Rules Now</>
                            )}
                        </button>
                    </div>

                    {rules.length === 0 ? (
                        <div className="text-center py-16">
                            <h3 className="text-2xl font-bold text-gray-800 mb-3">
                                Ready to automate your trading?
                            </h3>
                            <p className="text-gray-500 text-lg mb-6 max-w-md mx-auto">
                                Create your first trading rule using natural
                                language above. Our AI will convert it into
                                actionable trading logic.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {rules.map((rule) => {
                                const isExpanded = expandedRules.has(rule.id);
                                const parsedPrompt =
                                    rule.rule.prompt ||
                                    (rule.rule.action && rule.rule.trigger
                                        ? `${rule.rule.action.side?.toUpperCase()} ${
                                              rule.rule.action.ticker
                                          }`
                                        : "Trading Rule");

                                return (
                                    <div
                                        key={rule.id}
                                        className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-all"
                                    >
                                        {/* Collapsed View */}
                                        <div className="p-4 flex items-center justify-between">
                                            <div className="flex items-center gap-4 flex-1">
                                                {/* Toggle Switch */}
                                                <button
                                                    onClick={() =>
                                                        toggleRuleStatus(
                                                            rule.id,
                                                            rule.status
                                                        )
                                                    }
                                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                                        rule.status === "active"
                                                            ? "bg-green-500"
                                                            : "bg-gray-300"
                                                    }`}
                                                >
                                                    <span
                                                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                                            rule.status ===
                                                            "active"
                                                                ? "translate-x-6"
                                                                : "translate-x-1"
                                                        }`}
                                                    />
                                                </button>

                                                {/* Rule Summary */}
                                                <div className="flex-1">
                                                    <h3 className="font-semibold text-gray-900">
                                                        {parsedPrompt}
                                                    </h3>
                                                    <p className="text-xs text-gray-500">
                                                        Created{" "}
                                                        {new Date(
                                                            rule.created_at
                                                        ).toLocaleDateString()}
                                                    </p>
                                                </div>

                                                {/* Status Badge */}
                                                <span
                                                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                                                        rule.status === "active"
                                                            ? "bg-green-100 text-green-700"
                                                            : "bg-gray-100 text-gray-600"
                                                    }`}
                                                >
                                                    {rule.status === "active"
                                                        ? "Active"
                                                        : "Inactive"}
                                                </span>
                                            </div>

                                            {/* Expand/Delete Buttons */}
                                            <div className="flex items-center gap-2 ml-4">
                                                <button
                                                    onClick={() =>
                                                        toggleRuleExpanded(
                                                            rule.id
                                                        )
                                                    }
                                                    className="text-gray-400 hover:text-gray-600 transition p-2"
                                                >
                                                    <svg
                                                        className={`w-5 h-5 transition-transform ${
                                                            isExpanded
                                                                ? "rotate-180"
                                                                : ""
                                                        }`}
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={2}
                                                            d="M19 9l-7 7-7-7"
                                                        />
                                                    </svg>
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        deleteRule(rule.id)
                                                    }
                                                    className="text-gray-400 hover:text-red-600 transition p-2"
                                                >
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
                                                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                                        />
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>

                                        {/* Expanded View */}
                                        {isExpanded && (
                                            <div className="border-t border-gray-200 p-4 bg-gray-50">
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {/* Trigger Info */}
                                                    {rule.rule.trigger && (
                                                        <div className="bg-white rounded-lg p-3 border border-gray-200">
                                                            <div className="text-xs font-semibold text-gray-500 mb-2">
                                                                TRIGGER
                                                            </div>
                                                            <div className="text-sm space-y-1">
                                                                <div>
                                                                    <span className="font-medium">
                                                                        Type:
                                                                    </span>{" "}
                                                                    {
                                                                        rule
                                                                            .rule
                                                                            .trigger
                                                                            .type
                                                                    }
                                                                </div>
                                                                {rule.rule
                                                                    .trigger
                                                                    .source && (
                                                                    <div>
                                                                        <span className="font-medium">
                                                                            Source:
                                                                        </span>{" "}
                                                                        {
                                                                            rule
                                                                                .rule
                                                                                .trigger
                                                                                .source
                                                                        }
                                                                    </div>
                                                                )}
                                                                {rule.rule
                                                                    .trigger
                                                                    .entities && (
                                                                    <div>
                                                                        <span className="font-medium">
                                                                            Entities:
                                                                        </span>{" "}
                                                                        {rule.rule.trigger.entities.join(
                                                                            ", "
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Action Info */}
                                                    {rule.rule.action && (
                                                        <div className="bg-white rounded-lg p-3 border border-gray-200">
                                                            <div className="text-xs font-semibold text-gray-500 mb-2">
                                                                ACTION
                                                            </div>
                                                            <div className="text-sm space-y-1">
                                                                <div>
                                                                    <span className="font-medium">
                                                                        Side:
                                                                    </span>{" "}
                                                                    <span className="uppercase font-bold text-blue-600">
                                                                        {
                                                                            rule
                                                                                .rule
                                                                                .action
                                                                                .side
                                                                        }
                                                                    </span>
                                                                </div>
                                                                <div>
                                                                    <span className="font-medium">
                                                                        Ticker:
                                                                    </span>{" "}
                                                                    {
                                                                        rule
                                                                            .rule
                                                                            .action
                                                                            .ticker
                                                                    }
                                                                </div>
                                                                {rule.rule
                                                                    .action
                                                                    .size && (
                                                                    <div>
                                                                        <span className="font-medium">
                                                                            Size:
                                                                        </span>{" "}
                                                                        {
                                                                            rule
                                                                                .rule
                                                                                .action
                                                                                .size
                                                                                .value
                                                                        }{" "}
                                                                        {rule
                                                                            .rule
                                                                            .action
                                                                            .size
                                                                            .type ===
                                                                            "shares" &&
                                                                            "shares"}
                                                                        {rule
                                                                            .rule
                                                                            .action
                                                                            .size
                                                                            .type ===
                                                                            "percent" &&
                                                                            "% portfolio"}
                                                                        {rule
                                                                            .rule
                                                                            .action
                                                                            .size
                                                                            .type ===
                                                                            "notional" &&
                                                                            "USD"}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Condition/Signal Info */}
                                                    {rule.rule.trigger
                                                        ?.signal && (
                                                        <div className="bg-white rounded-lg p-3 border border-gray-200">
                                                            <div className="text-xs font-semibold text-gray-500 mb-2">
                                                                CONDITION
                                                            </div>
                                                            <div className="text-sm space-y-1">
                                                                {(Array.isArray(
                                                                    rule.rule
                                                                        .trigger
                                                                        .signal
                                                                )
                                                                    ? rule.rule
                                                                          .trigger
                                                                          .signal
                                                                    : [
                                                                          rule
                                                                              .rule
                                                                              .trigger
                                                                              .signal,
                                                                      ]
                                                                ).map(
                                                                    (
                                                                        signal: any,
                                                                        idx: number
                                                                    ) => (
                                                                        <div
                                                                            key={
                                                                                idx
                                                                            }
                                                                        >
                                                                            {
                                                                                signal
                                                                                    .indicator
                                                                                    ?.name
                                                                            }{" "}
                                                                            {
                                                                                signal.operator
                                                                            }{" "}
                                                                            {
                                                                                signal.threshold
                                                                            }
                                                                            {signal
                                                                                .indicator
                                                                                ?.period &&
                                                                                ` (${signal.indicator.period})`}
                                                                        </div>
                                                                    )
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Risk Management */}
                                                    {rule.rule.risk &&
                                                        Object.keys(
                                                            rule.rule.risk
                                                        ).length > 0 && (
                                                            <div className="bg-white rounded-lg p-3 border border-gray-200">
                                                                <div className="text-xs font-semibold text-gray-500 mb-2">
                                                                    RISK
                                                                    MANAGEMENT
                                                                </div>
                                                                <div className="text-sm space-y-1">
                                                                    {rule.rule
                                                                        .risk
                                                                        .stop_loss_pct && (
                                                                        <div>
                                                                            Stop
                                                                            Loss:{" "}
                                                                            {
                                                                                rule
                                                                                    .rule
                                                                                    .risk
                                                                                    .stop_loss_pct
                                                                            }
                                                                            %
                                                                        </div>
                                                                    )}
                                                                    {rule.rule
                                                                        .risk
                                                                        .take_profit_pct && (
                                                                        <div>
                                                                            Take
                                                                            Profit:{" "}
                                                                            {
                                                                                rule
                                                                                    .rule
                                                                                    .risk
                                                                                    .take_profit_pct
                                                                            }
                                                                            %
                                                                        </div>
                                                                    )}
                                                                    {rule.rule
                                                                        .risk
                                                                        .max_allocation_pct && (
                                                                        <div>
                                                                            Max
                                                                            Allocation:{" "}
                                                                            {
                                                                                rule
                                                                                    .rule
                                                                                    .risk
                                                                                    .max_allocation_pct
                                                                            }
                                                                            %
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}
                                                </div>

                                                {/* Original Prompt (if available) */}
                                                {rule.rule.prompt && (
                                                    <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                                        <div className="text-xs font-semibold text-blue-700 mb-1">
                                                            Original Request
                                                        </div>
                                                        <div className="text-sm text-gray-700 italic">
                                                            "{rule.rule.prompt}"
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

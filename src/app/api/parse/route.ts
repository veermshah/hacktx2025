import { createClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { parseNaturalLanguageRule } from "@/lib/gemini";

export async function POST(request: Request) {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await request.json();
        const { prompt } = body;

        if (!prompt || typeof prompt !== "string") {
            return NextResponse.json(
                { error: "Prompt is required" },
                { status: 400 }
            );
        }

        // Parse the natural language rule using Gemini
        const parsedRule = await parseNaturalLanguageRule(prompt);

        // Save to database
        const { data, error } = await supabase
            .from("rules")
            .insert({
                user_id: user.id,
                rule: parsedRule,
                status: "active",
            })
            .select()
            .single();

        if (error) {
            throw error;
        }

        return NextResponse.json({
            success: true,
            rule: data,
            parsed: parsedRule,
        });
    } catch (error: any) {
        console.error("Error parsing rule:", error);
        return NextResponse.json(
            {
                error: error.message || "Failed to parse rule",
                details: error.toString(),
            },
            { status: 500 }
        );
    }
}

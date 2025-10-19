import { createClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { executeNow } from "@/lib/scheduler";

// Manual execution endpoint for testing
export async function POST(request: Request) {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const results = await executeNow();

        return NextResponse.json({
            success: true,
            results,
            summary: {
                total: results.length,
                executed: results.filter((r) => r.executed).length,
                conditionsMet: results.filter((r) => r.conditionMet).length,
                errors: results.filter((r) => r.error).length,
            },
        });
    } catch (error: any) {
        console.error("Error executing rules:", error);
        return NextResponse.json(
            { error: error.message || "Failed to execute rules" },
            { status: 500 }
        );
    }
}

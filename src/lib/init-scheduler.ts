// Optional: Start the scheduler when the app starts
// This file can be imported in your Next.js app layout or a standalone service

import { schedulePreMarketExecution } from "@/lib/scheduler";

export function initializeScheduler() {
    if (
        process.env.NODE_ENV === "production" ||
        process.env.ENABLE_SCHEDULER === "true"
    ) {
        console.log("🚀 Initializing trading rule scheduler...");
        schedulePreMarketExecution();
    } else {
        console.log(
            "ℹ️  Scheduler disabled in development. Set ENABLE_SCHEDULER=true to enable."
        );
    }
}

// Auto-initialize if running in production
if (typeof window === "undefined") {
    // Server-side only
    initializeScheduler();
}

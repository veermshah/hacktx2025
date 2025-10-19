import cron from "node-cron";
import { executeAllActiveRules } from "./rule-executor";
import { getClock } from "./alpaca";

let scheduledJob: ReturnType<typeof cron.schedule> | null = null;

export function schedulePreMarketExecution() {
    // Run every weekday at 9:25 AM ET (5 minutes before market open at 9:30 AM)
    // Cron format: minute hour day month weekday
    // 9:25 AM ET = adjust based on your server timezone

    // This assumes server is in ET timezone
    // For other timezones, adjust accordingly
    const cronExpression = "25 9 * * 1-5"; // Mon-Fri at 9:25 AM

    if (scheduledJob) {
        scheduledJob.stop();
    }

    scheduledJob = cron.schedule(
        cronExpression,
        async () => {
            console.log("==================================");
            console.log(
                `[${new Date().toISOString()}] Pre-market rule execution started`
            );

            try {
                // Check if market is open or opening soon
                const clock = await getClock();
                console.log(
                    `Market is ${
                        clock.is_open ? "OPEN" : "CLOSED"
                    }, next open: ${clock.next_open}`
                );

                // Execute all active rules
                const results = await executeAllActiveRules();

                console.log(`Executed ${results.length} rules`);
                console.log(
                    `  - ${
                        results.filter((r) => r.executed).length
                    } trades placed`
                );
                console.log(
                    `  - ${
                        results.filter((r) => r.conditionMet).length
                    } conditions met`
                );
                console.log(
                    `  - ${results.filter((r) => r.error).length} errors`
                );
            } catch (error) {
                console.error("Error in scheduled execution:", error);
            }

            console.log(
                `[${new Date().toISOString()}] Pre-market rule execution completed`
            );
            console.log("==================================");
        },
        {
            timezone: "America/New_York", // Eastern Time
        }
    );

    console.log("✅ Scheduled pre-market execution: Weekdays at 9:25 AM ET");
}

export function stopScheduledExecution() {
    if (scheduledJob) {
        scheduledJob.stop();
        scheduledJob = null;
        console.log("❌ Stopped scheduled execution");
    }
}

// For manual/testing execution
export async function executeNow() {
    console.log("Manual execution triggered");
    const results = await executeAllActiveRules();
    return results;
}

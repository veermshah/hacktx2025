import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import CreateRuleClient from "./CreateRuleClient";

export default async function CreateRulePage() {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login");
    }

    // Fetch user's existing rules
    const { data: rules, error } = await supabase
        .from("rules")
        .select("*")
        .order("created_at", { ascending: false });

    return <CreateRuleClient user={user} initialRules={rules || []} />;
}

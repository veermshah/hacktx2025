import { redirect } from "next/navigation";

// There is no separate landing page yet. Middleware sends signed-in users on to /dashboard.
export default function Home() {
    redirect("/login");
}

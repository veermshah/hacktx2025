"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-client";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";

interface ProfileClientProps {
    user: User;
}

export default function ProfileClient({ user }: ProfileClientProps) {
    const [email, setEmail] = useState(user.email || "");
    const [phone, setPhone] = useState(user.phone || "");
    const [fullName, setFullName] = useState(
        user.user_metadata?.full_name || ""
    );
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);

    const router = useRouter();
    const supabase = createClient();

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        try {
            // Update user metadata (name, phone)
            const { error: metadataError } = await supabase.auth.updateUser({
                data: {
                    full_name: fullName,
                },
                phone: phone || undefined,
            });

            if (metadataError) throw metadataError;

            setMessage({
                type: "success",
                text: "Profile updated successfully!",
            });
            router.refresh();
        } catch (error: any) {
            console.error("Error updating profile:", error);
            setMessage({
                type: "error",
                text: error.message || "Failed to update profile",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateEmail = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        try {
            const { error } = await supabase.auth.updateUser({
                email: email,
            });

            if (error) throw error;

            setMessage({
                type: "success",
                text: "Confirmation email sent! Please check your inbox to verify the new email address.",
            });
        } catch (error: any) {
            console.error("Error updating email:", error);
            setMessage({
                type: "error",
                text: error.message || "Failed to update email",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleUpdatePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        if (newPassword !== confirmPassword) {
            setMessage({ type: "error", text: "New passwords don't match!" });
            setLoading(false);
            return;
        }

        if (newPassword.length < 6) {
            setMessage({
                type: "error",
                text: "Password must be at least 6 characters long",
            });
            setLoading(false);
            return;
        }

        try {
            const { error } = await supabase.auth.updateUser({
                password: newPassword,
            });

            if (error) throw error;

            setMessage({
                type: "success",
                text: "Password updated successfully!",
            });
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
        } catch (error: any) {
            console.error("Error updating password:", error);
            setMessage({
                type: "error",
                text: error.message || "Failed to update password",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        router.push("/login");
        router.refresh();
    };

    return (
        <div className="min-h-screen">
            <div className="max-w-4xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-gray-900 mb-2">
                        Profile Settings
                    </h1>
                    <p className="text-gray-600">
                        Manage your account settings and preferences
                    </p>
                </div>

                {/* Success/Error Message */}
                {message && (
                    <div
                        className={`mb-6 p-4 rounded-xl border ${
                            message.type === "success"
                                ? "bg-green-50 border-green-200 text-green-800"
                                : "bg-red-50 border-red-200 text-red-800"
                        }`}
                    >
                        <p className="font-semibold">
                            {message.type === "success" ? "Success!" : "Error"}
                        </p>
                        <p>{message.text}</p>
                    </div>
                )}

                {/* Profile Information */}
                <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100 mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6">
                        Personal Information
                    </h2>
                    <form onSubmit={handleUpdateProfile} className="space-y-6">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Full Name
                            </label>
                            <input
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-cyan-400 focus:outline-none"
                                placeholder="Enter your full name"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Phone Number
                            </label>
                            <input
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-cyan-400 focus:outline-none"
                                placeholder="+1 (555) 123-4567"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                User ID
                            </label>
                            <input
                                type="text"
                                value={user.id}
                                disabled
                                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 text-gray-500"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Your unique user identifier (read-only)
                            </p>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-magenta-500 hover:bg-magenta-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? "Updating..." : "Update Profile"}
                        </button>
                    </form>
                </div>

                {/* Email Settings */}
                <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100 mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6">
                        Email Address
                    </h2>
                    <form onSubmit={handleUpdateEmail} className="space-y-6">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Email Address
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-cyan-400 focus:outline-none"
                                placeholder="your.email@example.com"
                                required
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Changing your email will require verification
                            </p>
                        </div>

                        <button
                            type="submit"
                            disabled={loading || email === user.email}
                            className="w-full bg-magenta-500 hover:bg-magenta-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? "Updating..." : "Update Email"}
                        </button>
                    </form>
                </div>

                {/* Password Settings */}
                <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100 mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6">
                        Change Password
                    </h2>
                    <form onSubmit={handleUpdatePassword} className="space-y-6">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                New Password
                            </label>
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-cyan-400 focus:outline-none"
                                placeholder="Enter new password"
                                minLength={6}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Confirm New Password
                            </label>
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) =>
                                    setConfirmPassword(e.target.value)
                                }
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-cyan-400 focus:outline-none"
                                placeholder="Confirm new password"
                                minLength={6}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={
                                loading || !newPassword || !confirmPassword
                            }
                            className="w-full bg-magenta-500 hover:bg-magenta-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? "Updating..." : "Update Password"}
                        </button>
                    </form>
                </div>

                {/* Account Actions */}
                <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6">
                        Account Actions
                    </h2>
                    <div className="space-y-4">
                        <button
                            onClick={handleSignOut}
                            className="w-full bg-red-500 text-white px-6 py-3 rounded-xl font-semibold hover:bg-red-600 transition-all"
                        >
                            Sign Out
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

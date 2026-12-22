"use client";

import React, { useEffect, useState } from "react";
import { CgProfile } from "react-icons/cg";
import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import type { User } from "@supabase/supabase-js";

export default function Navbar() {
    const [user, setUser] = useState<User | null>(null);
    const supabase = createClient();

    useEffect(() => {
        // Get initial user
        supabase.auth.getUser().then(({ data: { user } }) => {
            setUser(user);
        });

        // Listen for auth changes
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
        });

        return () => subscription.unsubscribe();
    }, []);

    const createWaveText = (text: string) => {
        return text.split("").map((char, index) => (
            <span
                key={index}
                className="inline-block letter-wave"
                style={{ animationDelay: `${index * 0.1}s` }}
            >
                {char === " " ? "\u00A0" : char}
            </span>
        ));
    };

    return (
        <div className="flex flex-wrap lg:mx-16 p-4 gap-x-4 items-center justify-between text-black text-3xl lg:text-4xl font-bold bg-transparent">
            <Link href={user ? "/dashboard" : "/"}>
                <h1 className="font-ankh relative cursor-pointer px-4 py-2 group wiggle-text">
                    <span className="absolute inset-0 bg-pink-500 rounded-3xl scale-0 group-hover:scale-100 transition-transform duration-300 origin-center -z-10"></span>
                    <span className="relative z-10 group-hover:text-white transition-colors duration-300">
                        {createWaveText("Tuner")}
                    </span>
                </h1>
            </Link>
            <div className="order-last lg:order-none flex flex-wrap justify-center w-full lg:w-auto xl:mx-36 lg:gap-8 items-center text-base lg:text-2xl font-semibold">
                <Link href="/create-rule">
                    <h1 className="relative cursor-pointer px-4 py-2 group wiggle-text">
                        <span className="absolute inset-0 bg-blue-500 rounded-3xl scale-0 group-hover:scale-100 transition-transform duration-300 origin-center -z-10"></span>
                        <span className="relative z-10 group-hover:text-white transition-colors duration-300">
                            {createWaveText("Rules")}
                        </span>
                    </h1>
                </Link>
                <Link href="/transactions">
                    <h1 className="relative cursor-pointer px-4 py-2 group wiggle-text">
                        <span className="absolute inset-0 bg-green-500 rounded-3xl scale-0 group-hover:scale-100 transition-transform duration-300 origin-center -z-10"></span>
                        <span className="relative z-10 group-hover:text-white transition-colors duration-300">
                            {createWaveText("Transactions")}
                        </span>
                    </h1>
                </Link>
                <h1 className="relative cursor-pointer px-4 py-2 group wiggle-text">
                    <span className="absolute inset-0 bg-yellow-400 rounded-3xl scale-0 group-hover:scale-100 transition-transform duration-300 origin-center -z-10"></span>
                    <span className="relative z-10 group-hover:text-white transition-colors duration-300">
                        {createWaveText("Backtesting")}
                    </span>
                </h1>
                <h1 className="relative cursor-pointer px-4 py-2 group wiggle-text">
                    <span className="absolute inset-0 bg-red-500 rounded-3xl scale-0 group-hover:scale-100 transition-transform duration-300 origin-center -z-10"></span>
                    <span className="relative z-10 group-hover:text-white transition-colors duration-300">
                        {createWaveText("Community")}
                    </span>
                </h1>
            </div>
            <Link href={user ? "/profile" : "/login"}>
                <CgProfile className="text-black text-4xl ml-auto cursor-pointer hover:scale-110 duration-75" />
            </Link>
        </div>
    );
}

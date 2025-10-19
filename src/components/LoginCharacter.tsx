"use client";

import { useEffect, useState, useRef } from "react";

interface LoginCharacterProps {
    isTypingEmail: boolean;
    isTypingPassword: boolean;
}

export default function LoginCharacter({
    isTypingEmail,
    isTypingPassword,
}: LoginCharacterProps) {
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
    const [rotation, setRotation] = useState(0);
    const [position, setPosition] = useState(0);
    const [isFacingRight, setIsFacingRight] = useState(true);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (containerRef.current && !isTypingEmail && !isTypingPassword) {
                const rect = containerRef.current.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;

                // Calculate angle to mouse
                const deltaX = e.clientX - centerX;
                const deltaY = e.clientY - centerY;
                const angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);

                setRotation(angle);
                setMousePosition({ x: deltaX, y: deltaY });
            }
        };

        window.addEventListener("mousemove", handleMouseMove);
        return () => window.removeEventListener("mousemove", handleMouseMove);
    }, [isTypingEmail, isTypingPassword]);

    // Update position and facing direction based on state
    useEffect(() => {
        if (isTypingEmail) {
            setPosition(200); // Walk to the right
            setIsFacingRight(true);
        } else if (isTypingPassword) {
            setPosition(-200); // Walk to the left
            setIsFacingRight(false);
        } else {
            setPosition(0); // Return to center
        }
    }, [isTypingEmail, isTypingPassword]);

    return (
        <div
            ref={containerRef}
            className="h-full w-full flex items-center justify-center bg-white overflow-hidden"
        >
            <div
                className="relative transition-all duration-700 ease-out"
                style={{
                    transform: `translateX(${position}px) ${
                        !isFacingRight ? "scaleX(-1)" : ""
                    }`,
                }}
            >
                {/* Main Body - Trapezoid */}
                <div className="relative">
                    {/* Trapezoid body */}
                    <div
                        className="relative"
                        style={{
                            width: 0,
                            height: 0,
                            borderBottom: "240px solid #60A5FA",
                            borderLeft: "100px solid transparent",
                            borderRight: "100px solid transparent",
                            filter: "drop-shadow(0 10px 20px rgba(0,0,0,0.1))",
                        }}
                    >
                        {/* Top irregular polygon head */}
                        <div
                            className="absolute left-1/2 transition-transform duration-500"
                            style={{
                                top: "-120px",
                                transform: `translateX(-50%) ${
                                    isTypingEmail
                                        ? "translateY(0)"
                                        : "translateY(0)"
                                }`,
                                animation: isTypingEmail
                                    ? "nod 0.6s ease-in-out infinite"
                                    : "none",
                            }}
                        >
                            {/* Head polygon wrapper */}
                            <div
                                style={{
                                    width: 0,
                                    height: 0,
                                    borderBottom: "120px solid #93C5FD",
                                    borderLeft: "70px solid transparent",
                                    borderRight: "90px solid transparent",
                                }}
                            >
                                {/* Eyes */}
                                <div
                                    className="absolute top-12 left-1/2 transform -translate-x-1/2 flex gap-7 transition-all duration-300"
                                    style={{
                                        opacity: isTypingPassword ? 0 : 1,
                                    }}
                                >
                                    {/* Left eye */}
                                    <div className="w-6 h-6 bg-gray-800 rounded-full"></div>
                                    {/* Right eye */}
                                    <div className="w-6 h-6 bg-gray-800 rounded-full"></div>
                                </div>

                                {/* Closed eyes (when typing password) */}
                                <div
                                    className="absolute top-12 left-1/2 transform -translate-x-1/2 flex gap-7 transition-all duration-300"
                                    style={{
                                        opacity: isTypingPassword ? 1 : 0,
                                    }}
                                >
                                    {/* Left closed eye - curved up */}
                                    <div className="w-6 h-3 border-b-[3px] border-gray-800 rounded-b-full"></div>
                                    {/* Right closed eye - curved up */}
                                    <div className="w-6 h-3 border-b-[3px] border-gray-800 rounded-b-full"></div>
                                </div>

                                {/* Happy mouth when typing email */}
                                {isTypingEmail && (
                                    <div className="absolute top-20 left-1/2 transform -translate-x-1/2">
                                        <div className="w-8 h-4 border-2 border-gray-800 border-t-transparent rounded-b-full"></div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Little feet at the bottom with walking animation */}
                        <div
                            className="absolute left-1/2 flex gap-16"
                            style={{
                                bottom: "-20px",
                                transform: "translateX(-50%)",
                                animation:
                                    isTypingEmail || isTypingPassword
                                        ? "walk 0.4s ease-in-out infinite"
                                        : "none",
                            }}
                        >
                            <div className="w-8 h-4 bg-blue-300 rounded-full"></div>
                            <div className="w-8 h-4 bg-blue-300 rounded-full"></div>
                        </div>
                    </div>
                </div>

                {/* Shadow */}
                <div
                    className="absolute top-64 left-1/2 transform -translate-x-1/2 w-48 h-5 bg-black opacity-10 rounded-full blur-sm"
                    style={{
                        transform: "translate(-50%, 0) scaleX(1.2)",
                    }}
                ></div>
            </div>

            <style jsx>{`
                @keyframes nod {
                    0%,
                    100% {
                        transform: translateX(-50%) translateY(0);
                    }
                    50% {
                        transform: translateX(-50%) translateY(3px);
                    }
                }

                @keyframes walk {
                    0%,
                    100% {
                        transform: translateX(-50%) translateY(0);
                    }
                    50% {
                        transform: translateX(-50%) translateY(-3px);
                    }
                }

                @keyframes wiggleHand {
                    0%,
                    100% {
                        transform: translateY(0);
                    }
                    50% {
                        transform: translateY(-2px);
                    }
                }
            `}</style>
        </div>
    );
}

"use client";

import React, { useState, ChangeEvent, KeyboardEvent, ReactNode } from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";

interface SInputFieldProps {
    label: string;
    value?: string | number;
    onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
    onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
    type?: React.HTMLInputTypeAttribute;
    rightIcon?: ReactNode;
    error?: string;
    placeholder?: string;
    required?: boolean;
    readOnly?: boolean;
    disabled?: boolean;
    min?: number | null | undefined;
    max?: number | null | undefined;
    copy?: boolean;
}

export default function InputField({
    label,
    value = "",
    onChange,
    onKeyDown,
    type = "text",
    rightIcon = null,
    error = "",
    placeholder = "",
    required = false,
    readOnly = false,
    disabled = false,
    min = null,
    max = null,
    copy = false,
}: SInputFieldProps) {
    const [showPassword, setShowPassword] = useState(false);
    const [copied, setCopied] = useState(false);

    const isPassword = type === "password";

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(String(value ?? ""));
            setCopied(true);

            setTimeout(() => {
                setCopied(false);
            }, 1500);
        } catch (err) {
            console.error("Failed to copy:", err);
        }
    };

    return (
        <div className="w-full mt-auto">
            <label className="block text-sm font-medium text-slate-700">
                {label} {required && <span className="text-red-700">*</span>}
            </label>

            <div className="relative">
                <input
                    type={isPassword ? (showPassword ? "text" : "password") : type}
                    value={value}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={onChange}
                    onKeyDown={onKeyDown}
                    placeholder={placeholder}
                    readOnly={readOnly}
                    disabled={disabled}
                    min={type === "number" ? (min ?? undefined) : undefined}
                    max={type === "number" ? (max ?? undefined) : undefined}
                    className={`
                        w-full mt-1 bg-white text-sm rounded-md px-3 py-2
                        ${rightIcon || isPassword || copy ? "pr-10" : ""}
                        ${error
                            ? "border-red-600 border-2"
                            : "border-input focus:border-brand-blue-dark focus:ring-1 focus:ring-brand-blue-dark"
                        }
                        ${readOnly ? "bg-gray-100 cursor-not-allowed" : ""}
                        border focus:outline-none
                        ${type === "number" ? "appearance-none" : ""}
                    `}
                    style={type === "number" ? { MozAppearance: "textfield", } : undefined}
                />

                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="cursor-pointer absolute mt-0.5 right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                        {showPassword ? <Eye size={19} /> : <EyeOff size={19} />}
                    </button>
                )}

                {!isPassword && copy && (
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="cursor-pointer absolute mt-0.5 right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        title={copied ? "Copied!" : "Copy"}
                    >
                        {copied ? <Check size={18} /> : <Copy size={18} />}
                    </button>
                )}

                {!isPassword && !copy && rightIcon && (
                    <span className="absolute mt-0.5 right-3 top-1/2 -translate-y-1/2 text-gray-400">
                        {rightIcon}
                    </span>
                )}
            </div>

            {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
        </div>
    );
}
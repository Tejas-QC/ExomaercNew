"use client";

import React, {
    ChangeEvent,
    KeyboardEvent,
    ReactNode,
} from "react";

interface TextareaFieldProps {
    label: string;
    value?: string;
    onChange?: (e: ChangeEvent<HTMLTextAreaElement>) => void;
    onKeyDown?: (e: KeyboardEvent<HTMLTextAreaElement>) => void;
    rightIcon?: ReactNode;
    error?: string;
    placeholder?: string;
    required?: boolean;
    readOnly?: boolean;
    disabled?: boolean;
    rows?: number;
}

export default function TextareaField({
    label,
    value = "",
    onChange,
    onKeyDown,
    rightIcon = null,
    error = "",
    placeholder = "",
    required = false,
    readOnly = false,
    disabled = false,
    rows = 3,
}: TextareaFieldProps) {
    return (
        <div className="w-full mt-auto">
            <label className="block text-sm font-medium text-slate-700">
                {label} {required && <span className="text-red-700">*</span>}
            </label>

            <div className="relative">
                <textarea
                    value={value ?? ""}
                    onChange={onChange}
                    onKeyDown={onKeyDown}
                    placeholder={placeholder}
                    rows={rows}
                    readOnly={readOnly}
                    disabled={disabled}
                    className={` w-full mt-1 bg-white text-sm rounded-md px-3 py-2 resize-none ${rightIcon ? "pr-10" : ""} ${error ? "border-red-600 border-2" : "border-input focus:border-brand-blue-dark focus:ring-1 focus:ring-brand-blue-dark"} ${readOnly ? "bg-gray-100 cursor-not-allowed" : ""} border focus:outline-none `}
                />

                {rightIcon && (
                    <span className="absolute right-3 top-3 text-gray-400">
                        {rightIcon}
                    </span>
                )}
            </div>

            {error && (
                <p className="mt-1 text-sm text-red-700">
                    {error}
                </p>
            )}
        </div>
    );
}
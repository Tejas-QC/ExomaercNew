"use client";

import { useId } from "react";
import Select, {
    MultiValue,
    SingleValue,
    components,
    type OptionProps,
    type SingleValueProps,
} from "react-select";

interface OptionBadge {
    text: string;
    tone: "green" | "red" | "amber" | "gray";
}

const optionHighlight = "color-mix(in srgb, var(--brand-blue) 12%, var(--background))";

const badgeColors = {
    green: "bg-green-100 text-green-800",
    red: "bg-red-100 text-red-700",
    amber: "bg-amber-100 text-amber-800",
    gray: "bg-gray-100 text-gray-700",
};

interface Option {
    id?: string | number;
    value?: string | number;
    name?: string;
    label?: string;
    searchText?: string;
    badge?: OptionBadge;
    code?: string;
    icon?: React.ComponentType<{ size?: number }>;
}

interface FormattedOption {
    value: string | number;
    label: string;
    searchText?: string;
    badge?: OptionBadge;
    icon?: React.ComponentType<{ size?: number }>;
}

interface SelectFieldProps {
    label: string;
    hideLabel?: boolean;
    value: string | number | Array<string | number> | null;
    onChange: (value: string | number | Array<string | number> | null) => void;
    options?: Option[];
    placeholder?: string;
    error?: string;
    optional?: boolean;
    isMulti?: boolean;
    required?: boolean;
    isClearable?: boolean;
    disabled?: boolean;
    onSearchInput?: (value: string) => void;
}

export default function SelectField({
    label,
    hideLabel = false,
    value,
    onChange,
    options = [],
    placeholder = "Select option",
    error = "",
    optional = false,
    isMulti = false,
    required = false,
    isClearable = true,
    disabled = false,
    onSearchInput,
}: SelectFieldProps) {
    const inputId = useId();

    const formattedOptions: FormattedOption[] = options.map((opt) => ({
        value: opt.id ?? opt.value ?? "",
        label: opt.code ? `${opt.name ?? opt.label} (${opt.code})` : opt.name ?? opt.label ?? "",
        searchText: opt.searchText,
        badge: opt.badge,
        icon: opt.icon,
    }));

    const selectedValue = isMulti ? formattedOptions.filter((opt) =>
        Array.isArray(value)
            ? value.map(String).includes(String(opt.value))
            : false
    ) : formattedOptions.find(
        (opt) => String(opt.value) === String(value)
    ) ?? null;

    const OptionComponent = (props: OptionProps<FormattedOption, false>) => {
        const Icon = props.data.icon;

        return (
            <components.Option {...props}>
                <div className="flex items-center gap-2">
                    {Icon && <Icon size={18} />}
                    <span>{props.data.label}</span>
                    {props.data.badge && (
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${badgeColors[props.data.badge.tone]}`}>
                            {props.data.badge.text}
                        </span>
                    )}
                </div>
            </components.Option>
        );
    };

    const SingleValueComponent = (props: SingleValueProps<FormattedOption, false>) => {
        const Icon = props.data.icon;

        return (
            <components.SingleValue {...props}>
                <div className="flex items-center gap-2">
                    {Icon && <Icon size={18} />}
                    <span>{props.data.label}</span>
                    {props.data.badge && (
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${badgeColors[props.data.badge.tone]}`}>
                            {props.data.badge.text}
                        </span>
                    )}
                </div>
            </components.SingleValue>
        );
    };

    return (
        <div className="w-full">
            <label htmlFor={inputId} className={hideLabel ? "sr-only" : "text-sm"}>
                {label} {optional && "(optional)"}{" "}
                {required && <span className="text-red-700">*</span>}
            </label>

            <div className={hideLabel ? undefined : "mt-1"}>
                <Select<FormattedOption, boolean>
                    inputId={inputId}
                    instanceId={inputId}
                    options={formattedOptions}
                    value={selectedValue}
                    isMulti={isMulti}
                    onChange={(selected) => {
                        if (isMulti) {
                            onChange(
                                (selected as MultiValue<FormattedOption>).map(
                                    (item) => item.value
                                )
                            );
                        } else {
                            onChange(
                                (selected as SingleValue<FormattedOption>)?.value ?? null
                            );
                        }
                    }}
                    placeholder={placeholder}
                    isClearable={isClearable}
                    isSearchable
                    filterOption={onSearchInput ? null : (candidate, input) => {
                        const query = input.trim().toLocaleLowerCase();
                        if (!query) return true;

                        const searchableText = `${candidate.label} ${candidate.data.searchText ?? ""} ${candidate.data.badge?.text ?? ""}`.toLocaleLowerCase();
                        if (searchableText.includes(query)) return true;

                        const queryDigits = query.replace(/\D/g, "");
                        const optionDigits = `${candidate.label} ${candidate.data.searchText ?? ""} ${candidate.data.badge?.text ?? ""}`.replace(/\D/g, "");
                        return queryDigits.length > 0 && optionDigits.includes(queryDigits);
                    }}
                    onInputChange={(value, meta) => {
                        onSearchInput?.(meta.action === "input-change" ? value : "");
                        return value;
                    }}
                    isDisabled={disabled}
                    menuPortalTarget={
                        typeof window !== "undefined" ? document.body : undefined
                    }
                    menuPosition="absolute"
                    menuPlacement="auto"
                    components={{
                        Option: OptionComponent,
                        SingleValue: SingleValueComponent,
                    }}
                    styles={{
                        control: (base, state) => {
                            const focusColor = error ? "var(--destructive)" : "var(--brand-blue-dark)";
                            const borderColor = error || state.isFocused ? focusColor : "var(--input)";
                            return {
                                ...base,
                                borderRadius: "0.5rem",
                                minHeight: "38px",
                                fontSize: "0.875rem",
                                backgroundColor: "var(--background)",
                                borderColor,
                                boxShadow: state.isFocused ? `0 0 0 1px ${focusColor}` : "none",
                                "&:hover": { borderColor },
                            };
                        },
                        placeholder: (base) => ({
                            ...base,
                            color: "var(--muted-foreground)",
                        }),
                        valueContainer: (base) => ({
                            ...base,
                            padding: "0 12px",
                        }),
                        menuPortal: (base) => ({
                            ...base,
                            zIndex: 9999,
                        }),
                        menu: (base) => ({
                            ...base,
                            backgroundColor: "var(--popover)",
                            zIndex: 9999,
                        }),
                        multiValue: (base) => ({ ...base, backgroundColor: optionHighlight }),
                        multiValueLabel: (base) => ({ ...base, color: "var(--foreground)" }),
                        multiValueRemove: (base) => ({
                            ...base,
                            color: "var(--brand-blue-dark)",
                            ":hover": {
                                backgroundColor: "var(--brand-blue-dark)",
                                color: "var(--brand-text)",
                            },
                        }),
                        option: (base, state) => ({
                            ...base,
                            color: state.isSelected ? "var(--brand-text)" : "var(--popover-foreground)",
                            backgroundColor: state.isSelected
                                ? "var(--brand-blue-dark)"
                                : state.isFocused ? optionHighlight : "var(--popover)",
                            ":active": { backgroundColor: state.isSelected ? "var(--brand-blue-dark)" : optionHighlight },
                            cursor: state.isDisabled ? "not-allowed" : "pointer",
                        }),
                    }}
                />
            </div>

            {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
        </div>
    )
};

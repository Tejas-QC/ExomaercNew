import { useState, ChangeEvent } from "react";

type Errors<T> = Partial<Record<keyof T, string | null>>;

export function useFormHandler<T extends object>(initialState: T) {
    const [form, setForm] = useState<T>(initialState);
    const [errors, setErrors] = useState<Errors<T>>({});

    const handleChange = (name: keyof T) =>
        (e: | ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement> | T[keyof T]) => {
            const value = typeof e === "object" && e !== null && "target" in e
                ? (e.target.value as T[keyof T])
                : e;

            setForm((prev) => ({
                ...prev,
                [name]: value,
            }));

            setErrors((prev) => ({
                ...prev,
                [name]: null,
            }));
        };

    const resetForm = (newState: T = initialState) => {
        setForm(newState);
        setErrors({});
    };

    const setFormData = (data: Partial<T> | ((prev: T) => T)) => {
        if (typeof data === "function") {
            setForm(data);
        } else {
            setForm((prev) => ({
                ...prev,
                ...data,
            }));
        }
    };

    return {
        form,
        setForm,
        handleChange,
        resetForm,
        errors,
        setErrors,
        setFormData,
    };
}
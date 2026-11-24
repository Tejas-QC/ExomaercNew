import { notFound } from "next/navigation";

export function adminRecordId(value: string) {
    const id = Number(value);
    if (!/^\d+$/.test(value) || id < 1 || id > 2_147_483_647) notFound();
    return id;
}

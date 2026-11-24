"use client";

import { useApolloClient, useMutation } from "@apollo/client/react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EXPORT_PRODUCT_CSV, IMPORT_PRODUCT_CSV } from "@/graphql/products/productOperations";
import { getGraphQLError } from "@/utils/graphqlError";

type CsvPage = { csv: string; nextCursor: number | null };
type Issue = { line: number; field: string; message: string };
type ImportResult = { imported: number; issues: Issue[] };

export default function ProductCsvActions({ canImport, canExport, onImported }: {
    canImport: boolean;
    canExport: boolean;
    onImported: () => void;
}) {
    const client = useApolloClient();
    const [exporting, setExporting] = useState(false);
    const [importing, setImporting] = useState(false);
    const [issues, setIssues] = useState<Issue[]>([]);
    const [showImport, setShowImport] = useState(false);
    const [importCsv] = useMutation<{ importProductCsv: ImportResult }>(IMPORT_PRODUCT_CSV);

    async function download() {
        setExporting(true);
        try {
            const chunks: string[] = [];
            let after: number | null = null;
            do {
                const result: { data?: { exportProductCsv: CsvPage } } = await client.query<{ exportProductCsv: CsvPage }>({
                    query: EXPORT_PRODUCT_CSV, variables: { after }, fetchPolicy: "no-cache",
                });
                const page = result.data?.exportProductCsv;
                if (!page) throw new Error("Could not export products.");
                chunks.push(page.csv);
                after = page.nextCursor;
            } while (after !== null);
            const url = URL.createObjectURL(new Blob(chunks, { type: "text/csv;charset=utf-8" }));
            const link = document.createElement("a");
            link.href = url;
            link.download = "exomaerc-products.csv";
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            toast.success("Products exported.");
        } catch (error) { toast.error(getGraphQLError(error)); }
        finally { setExporting(false); }
    }

    async function upload(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (importing) return;
        const form = event.currentTarget;
        const file = new FormData(form).get("csv");
        if (!(file instanceof File) || !file.size || file.size > 64 * 1024) {
            toast.error("Choose a CSV file up to 64 KB.");
            return;
        }
        setImporting(true);
        setIssues([]);
        try {
            const result = await importCsv({ variables: { csv: await file.text() } });
            const report = result.data?.importProductCsv;
            if (!report) throw new Error("Could not import products.");
            setIssues(report.issues);
            if (report.imported) {
                toast.success(`Imported ${report.imported} product(s).`);
                form.reset();
                onImported();
            }
            if (report.issues.length) toast.error("Some rows could not be imported.");
        } catch (error) { toast.error(getGraphQLError(error)); }
        finally { setImporting(false); }
    }

    if (!canImport && !canExport) return null;
    return <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
            {canExport && <Button type="button" variant="outline" disabled={exporting} onClick={download}>
                {exporting ? "Exporting…" : "Export CSV"}
            </Button>}
            {canImport && <Button type="button" variant="outline" aria-expanded={showImport}
                onClick={() => setShowImport(!showImport)}>Import CSV</Button>}
        </div>
        {showImport && <form onSubmit={upload} className="space-y-3 rounded-lg border bg-white p-4">
            <p>Use one row per SKU and include every variant for each product slug. Imports replace the saved product and variant list for matching slugs.</p>
            <p className="text-sm text-slate-600">
                Upload images in Media Library first. Use their Media IDs in <code>productMediaIds</code> or <code>variantMediaIds</code>,
                separated by <code>|</code>. The first product image is the main image.
            </p>
            <p className="text-sm text-slate-600">
                Use existing <code>brandId</code> and <code>categoryIds</code>, or add <code>brandSlug</code> and <code>categorySlugs</code> columns.
                Separate multiple categories with <code>|</code> and repeat the brand and categories on every row for a variable product.
            </p>
            <label htmlFor="product-csv" className="block text-sm font-medium">Product CSV (up to 64 KB)</label>
            <Input id="product-csv" name="csv" type="file" accept=".csv,text/csv" required disabled={importing} />
            <Button type="submit" disabled={importing}>{importing ? "Importing…" : "Run Import"}</Button>
            {issues.length > 0 && <ul className="max-h-56 space-y-1 overflow-auto text-sm text-red-700" role="alert">
                {issues.map((issue, index) => <li key={index}>Line {issue.line} · {issue.field} · {issue.message}</li>)}
            </ul>}
        </form>}
    </div>;
}

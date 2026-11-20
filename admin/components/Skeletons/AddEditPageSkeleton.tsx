export default function AddEditPageSkeleton() {
    return (
        <div className="w-full rounded-lg border bg-white p-4 shadow-sm animate-pulse">
            {[1, 2, 3].map((group) => (
                <div key={group} className="mb-5">
                    <div className="h-30 w-full rounded-md bg-gray-200" />
                </div>
            ))}

            <div className="flex justify-end gap-2 pt-4">
                <div className="h-10 w-24 rounded-md bg-gray-200" />
                <div className="h-10 w-32 rounded-md bg-gray-200" />
            </div>
        </div>
    );
}
export default function DataTableSkeleton() {
    return (
        <div className="w-full bg-white p-3 rounded animate-pulse" >
            <div className="flex justify-between mb-4" >
                <div className="h-8 w-32 bg-gray-200 rounded"></div>
                <div className="h-8 w-48 bg-gray-200 rounded"></div>
            </div>

            <div className="border rounded" >
                <div className="grid grid-cols-4 gap-4 p-3 border-b">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="h-6 bg-gray-200 rounded"></div>
                    ))}
                </div>

                {[...Array(4)].map((_, i) => (
                    <div key={i} className="grid grid-cols-4 gap-4 p-3 border-b">
                        {[...Array(4)].map((_, j) => (
                            <div key={j} className="h-6 bg-gray-200 rounded"></div>
                        ))}
                    </div>
                ))}
            </div>

            <div className="flex justify-between mt-4" >
                <div className="h-4 w-40 bg-gray-200 rounded"></div>
                <div className="h-8 w-32 bg-gray-200 rounded"></div>
            </div>
        </div>
    )
}
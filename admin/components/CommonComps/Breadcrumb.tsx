import Link from "next/link";

interface BreadcrumbItem {
    label: string;
    href?: string;
}

interface BreadcrumbProps {
    items: BreadcrumbItem[];
}

export default function Breadcrumb({ items }: BreadcrumbProps) {
    return (
        <nav className="flex items-center space-x-2 text-sm text-gray-600">
            {items.map((item, index) => {
                const isLast = index === items?.length - 1;

                return (
                    <div key={index} className="flex items-center space-x-2">
                        {item.href && !isLast ? (
                            <Link href={item?.href} className="hover:underline" >
                                {item?.label}
                            </Link>
                        ) : (
                            <span className={isLast ? "text-brand-blue font-medium" : ""} >
                                {item?.label}
                            </span>
                        )}

                        {!isLast && <span>/</span>}
                    </div>
                );
            })}
        </nav>
    );
}
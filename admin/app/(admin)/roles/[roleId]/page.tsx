import type { Metadata } from "next";
import RoleAddEditPage from "./RoleAddEditPage";

type PageProps = {
    params: Promise<{ roleId: string; }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { roleId } = await params;

    const isAddPage = roleId === "add";

    return {
        title: `${isAddPage ? "Add Role" : "Edit Role"} | Exomaerc`,
        description: isAddPage
            ? "Add a new role to Exomaerc."
            : "Edit an existing role in Exomaerc.",
    };
}

export default async function page({ params }: PageProps) {
    const { roleId } = await params;
    
    return <RoleAddEditPage roleId={roleId} />
}
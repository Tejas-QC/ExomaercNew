import AppSidebar from "@/components/AppSideBarComps/AppSidebar";
import Header from "@/components/Header/Header";
import { SidebarProvider } from "@/components/ui/sidebar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
return (
    <SidebarProvider >
        <AppSidebar />
        <div className="flex flex-col w-full min-w-0">
            <Header />
            <main className="w-full min-h-[calc(100vh-4rem)] overflow-hidden bg-[#e6ebf5] p-4 sm:p-6">
                {children}
            </main>
        </div>
    </SidebarProvider>
)
}   
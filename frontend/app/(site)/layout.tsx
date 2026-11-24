import type { ReactNode } from "react";
import { CustomerSessionProvider } from "../../components/Providers/CustomerSession";
import StoreFooter from "../../components/layout/StoreFooter";
import StoreHeader from "../../components/layout/StoreHeader";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <CustomerSessionProvider>
      <div className="storefront">
        <a className="skip-link" href="#main-content">Skip to content</a>
        <StoreHeader />
        {children}
        <StoreFooter />
      </div>
    </CustomerSessionProvider>
  );
}

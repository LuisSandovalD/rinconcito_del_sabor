import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ModuleContentSkeleton, type ModuleName } from "@/components/loading/module-loading";
import { KitchenPageSkeleton } from "@/components/module-states";
import { AuthPageSkeleton, ConsentPageSkeleton, CustomerAccountSkeleton, LegalPageSkeleton, ScannerPageSkeleton, StorefrontPageSkeleton, TableMenuSkeleton } from "@/components/loading/public-loading";

const modules: ModuleName[] = ["audit", "cash", "customers", "dashboard", "inventory", "operations", "orders", "products", "profile", "reports", "settings", "qr", "tables", "users"];
describe("layout-specific loading placeholders", () => {
  it.each(modules)("provides an accessible, nonempty skeleton for %s", module => {
    const markup = renderToStaticMarkup(createElement(ModuleContentSkeleton, { module }));
    expect(markup).toContain('aria-busy="true"');
    expect(markup.match(/data-slot="skeleton"/g)?.length).toBeGreaterThan(5);
  });
  it.each([KitchenPageSkeleton, AuthPageSkeleton, ConsentPageSkeleton, CustomerAccountSkeleton, LegalPageSkeleton, ScannerPageSkeleton, StorefrontPageSkeleton, TableMenuSkeleton])("renders a public or kitchen skeleton", Component => {
    const markup = renderToStaticMarkup(createElement(Component));
    expect(markup.match(/data-slot="skeleton"/g)?.length).toBeGreaterThan(5);
  });
});

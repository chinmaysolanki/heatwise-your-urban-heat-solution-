import { SiteFooter, SiteHeader } from "@/components/SiteHeader";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 py-10">{children}</main>
      <SiteFooter />
    </>
  );
}

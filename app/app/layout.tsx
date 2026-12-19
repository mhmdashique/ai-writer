import { Sidebar } from "@/components/app/Sidebar";

export const metadata = { title: "Workspace", robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-main)]">
      <Sidebar />
      <div className="lg:pl-[272px]">
        <main className="mx-auto w-full max-w-[1200px] px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pt-8">
          {children}
        </main>
      </div>
    </div>
  );
}

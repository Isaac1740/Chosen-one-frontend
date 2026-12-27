import { Brand } from "@/components/layout/Brand";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-8">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <Brand />
      <div className="w-full max-w-sm rounded-card border border-line bg-paper p-6 max-[400px]:p-4">
        {children}
      </div>
    </main>
  );
}

import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { FoundrReachProvider } from "@/hooks/use-foundrreach";
import { getServerAuthUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getServerAuthUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <FoundrReachProvider initialUser={user}>
      <AppShell>{children}</AppShell>
    </FoundrReachProvider>
  );
}

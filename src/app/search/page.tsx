import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { SearchClient } from "@/components/SearchClient";

export const dynamic = "force-dynamic";

export default async function SearchPage() {
  const user = await getSessionUser();
  return (
    <AppShell user={user}>
      <SearchClient isSignedIn={Boolean(user)} />
    </AppShell>
  );
}

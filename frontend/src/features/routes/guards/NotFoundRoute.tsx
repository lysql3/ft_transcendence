import { NavBar } from "@/components/layout/NavBar";
import { authClient } from "../../auth/lib/authClient";
import { Spinner } from "@/components/ui/Spinner";
import NotFoundPage from "@/pages/NotFoundPage";

export function NotFoundRoute() {
  const { data: session, isPending } = authClient.useSession();

  return (
    <div className="flex min-h-dvh flex-col">
      {isPending ? (
        <Spinner label="Checking your session..." />
      ) : (
        <NavBar type={session ? "UserNavBar" : "GuestNavBar"} />
      )}
      <NotFoundPage className="flex-1" />
    </div>
  );
}

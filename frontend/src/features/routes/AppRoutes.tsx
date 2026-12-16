import { Navigate, Outlet, Routes, Route } from "react-router-dom";

import LoginPage from "@/features/auth/pages/LoginPage";
import SignUpPage from "@/features/auth/pages/SignUpPage";
import TwoFactorPage from "@/features/auth/pages/TwoFactorPage";

import LandingPage from "@/pages/LandingPage";
import LegalPage from "@/pages/LegalPage";
import Dashboard from "@/features/dashboard/DashboardPage";
import ProfilePage from "@/features/profile/pages/ProfilePage";
import ChallengesPage from "@/features/challenges/pages/ChallengesPage";
import LeaderboardPage from "@/features/leaderboard/pages/LeaderboardPage";
import RoomPage from "@/features/rooms/pages/RoomPage";
import ChallengePage from "@/features/challenges/pages/ChallengePage";
import SettingsPage from "../settings/pages/SettingsPage";
import ChooseUsernamePage from "../auth/pages/ChooseUsernamePage";
import RoomMatchPage from "@/features/rooms/pages/RoomMatchPage";

import { ProtectedRoute } from "./guards/ProtectedRoute";
import { GuestRoute } from "./guards/GuestRoute";
import { authClient } from "../auth/lib/authClient";
import { NavBar } from "@/components/layout/NavBar";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { NotFoundRoute } from "./guards/NotFoundRoute";

function HomeRoute() {
  const { data: session, isPending, error, refetch } = authClient.useSession();

  if (isPending) {
    return <Spinner label="Checking your session..." />;
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-stack p-gutter"
      >
        <p>Unable to check your session.</p>
        <Button onClick={() => void refetch()}>Try again</Button>
      </div>
    );
  }

  return session ? <Navigate to="/dashboard" replace /> : <LandingPage />;
}

function GuestLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <NavBar type="GuestNavBar" />
      <Outlet />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRoute />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/choose-username" element={<ChooseUsernamePage />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/room" element={<RoomPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/:username" element={<ProfilePage />} />
        <Route path="/challenges" element={<ChallengesPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/challenges/:slug" element={<ChallengePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/room/:roomId/match" element={<RoomMatchPage />} />
      </Route>

      <Route element={<GuestLayout />}>
        <Route path="/privacy" element={<LegalPage kind="privacy" />} />
        <Route path="/terms" element={<LegalPage kind="terms" />} />
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/two-factor" element={<TwoFactorPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundRoute />} />
    </Routes>
  );
}

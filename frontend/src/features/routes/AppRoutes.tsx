import { Navigate, Outlet, Routes, Route } from "react-router-dom";

import LoginPage from "@/features/auth/pages/LoginPage";
import SignUpPage from "@/features/auth/pages/SignUpPage";
import ForgotPasswordPage from "@/features/auth/pages/ForgotPasswordPage";
import ResetPasswordPage from "@/features/auth/pages/ResetPasswordPage";
import ResetLinkSentPage from "@/features/auth/pages/ResetLinkSentPage";
import PasswordResetSuccessPage from "@/features/auth/pages/PasswordResetSuccessPage";

import LandingPage from "@/pages/LandingPage";
import Dashboard from "@/features/dashboard/DashboardPage";
import ProfilePage from "@/features/profile/pages/ProfilePage";
import ChallengesPage from "@/features/challenges/pages/ChallengesPage";
import LeaderboardPage from "@/features/leaderboard/pages/LeaderboardPage";
import ChallengePage from "@/features/challenges/pages/ChallengePage";
import SettingsPage from "../settings/pages/SettingsPage";
import ChooseUsernamePage from "../auth/pages/ChooseUsernamePage";

import { ProtectedRoute } from "./guards/ProtectedRoute";
import { GuestRoute } from "./guards/GuestRoute";
import { TokenGuard } from "./guards/TokenGuard";
import { ActionGuard } from "./guards/ActionGuard";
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
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/:username" element={<ProfilePage />} />
        <Route path="/challenges" element={<ChallengesPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/challenges/:slug" element={<ChallengePage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route element={<GuestLayout />}>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        <Route element={<TokenGuard />}>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        <Route element={<ActionGuard redirectTo="/forgot-password" />}>
          <Route path="/reset-link-sent" element={<ResetLinkSentPage />} />
        </Route>

        <Route element={<ActionGuard redirectTo="/login" />}>
          <Route
            path="/password-reset-success"
            element={<PasswordResetSuccessPage />}
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundRoute />} />
    </Routes>
  );
}

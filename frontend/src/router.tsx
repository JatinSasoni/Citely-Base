import { createBrowserRouter } from "react-router";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AppLayout } from "./pages/AppLayout";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ErrorPage } from "./pages/ErrorPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { InvitePage } from "./pages/InvitePage";
import { ChatTab } from "./pages/workspace/ChatTab";
import { DocumentsTab } from "./pages/workspace/DocumentsTab";
import { MembersTab } from "./pages/workspace/MembersTab";
import { SettingsTab } from "./pages/workspace/SettingsTab";
import { WorkspaceLayout } from "./pages/workspace/WorkspaceLayout";
import { WorkspacesPage } from "./pages/WorkspacesPage";

export const router = createBrowserRouter([
  {
    // Any page that crashes shows ErrorPage instead of a blank screen.
    errorElement: <ErrorPage />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
      { path: "/forgot-password", element: <ForgotPasswordPage /> },
      { path: "/reset-password", element: <ResetPasswordPage /> },
      { path: "/invite", element: <InvitePage /> },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: "/workspaces", element: <WorkspacesPage /> },
              {
                path: "/workspaces/:workspaceId",
                element: <WorkspaceLayout />,
                children: [
                  { index: true, element: <DocumentsTab /> },
                  { path: "chat", element: <ChatTab /> },
                  { path: "chat/:conversationId", element: <ChatTab /> },
                  { path: "members", element: <MembersTab /> },
                  { path: "settings", element: <SettingsTab /> },
                ],
              },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

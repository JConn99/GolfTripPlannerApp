import { ConfirmProvider } from "./confirm-dialog";

/** The web app (everything under /app): the logged-in experience, plus its log-in and join pages. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <ConfirmProvider>{children}</ConfirmProvider>;
}

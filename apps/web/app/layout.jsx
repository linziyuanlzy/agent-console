import "./globals.css";
import Sidebar from "../components/Sidebar";
import LockGate from "../components/LockGate";

export const metadata = {
  title: "OpenClaw Agents Console",
  description: "Local OpenClaw multi-agent operations console",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <LockGate>
          <div className="layout">
            <Sidebar />
            <main className="main">{children}</main>
          </div>
        </LockGate>
      </body>
    </html>
  );
}

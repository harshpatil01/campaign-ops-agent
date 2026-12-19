import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutGrid, Workflow, Inbox, History, RotateCcw, Layers, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "@/features/campaign-ops/store";

const tabs = [
  ["/", "Workspace", LayoutGrid],
  ["/intake", "Walkthrough", Workflow],
  ["/queue", "Review queue", Inbox],
  ["/activity", "Activity", History],
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useRouterState({ select: (r) => r.location });
  const { state, reset } = useDemo();
  const local = location.pathname === "/" && Boolean(location.search.workspace);
  const pending = state.bookings.filter((b) => b.status === "pending").length;
  return (
    <div className="paper ops-page">
      <header className="ops-top">
        <div className="ops-width ops-bar">
          <Link to="/" search={{}} className="ops-logo">
            <span>
              <Layers size={21} strokeWidth={2.2} />
            </span>
            Campaign Ops Agent
          </Link>
          {!local && (
            <nav aria-label="Main navigation">
              {tabs.map(([to, title, Icon]) => (
                <Link
                  key={to}
                  to={to}
                  search={{}}
                  aria-current={location.pathname === to ? "page" : undefined}
                >
                  <Icon size={16} />
                  {title}
                  {to === "/queue" && pending > 0 && <b>{pending}</b>}
                </Link>
              ))}
            </nav>
          )}
          {local ? (
            <span className="ops-secure">
              <ShieldCheck size={16} />
              Private
            </span>
          ) : (
            <button
              className="ops-reset"
              onClick={() => {
                reset();
                toast("Demo reset to its starting state");
              }}
            >
              <RotateCcw size={15} />
              Reset demo
            </button>
          )}
        </div>
      </header>
      <main className="ops-width ops-main">{children}</main>
      <footer className="ops-width ops-foot">
        <span>Campaign Ops Agent · Personal prototype</span>
        <span>
          <ShieldCheck size={15} />
          Briefs stay in your browser
        </span>
      </footer>
    </div>
  );
}

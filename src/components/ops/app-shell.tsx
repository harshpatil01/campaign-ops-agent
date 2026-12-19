import { Link, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  CalendarDays,
  FileText,
  FlaskConical,
  LayoutDashboard,
  ListChecks,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { DEMO_DATE, formatDate } from "@/features/campaign-ops/brief";
import { useDemo } from "@/features/campaign-ops/store";

import { IntegrationCard } from "./integration-card";

const NAV = [
  { title: "Overview", to: "/", icon: LayoutDashboard },
  { title: "Brief intake", to: "/intake", icon: FileText },
  { title: "Demo review queue", to: "/queue", icon: ListChecks },
  { title: "Activity", to: "/activity", icon: Activity },
] as const;

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M8 11h10M8 16h7M8 21h4"
        className="stroke-primary-foreground"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="m17 20 3 3 5.5-7"
        fill="none"
        className="stroke-primary-foreground"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AppSidebar({ pathname }: { pathname: string }) {
  const { state: sidebarState, isMobile, setOpenMobile } = useSidebar();
  const { state } = useDemo();
  const collapsed = sidebarState === "collapsed" && !isMobile;
  const pending = state.bookings.filter((booking) => booking.status === "pending").length;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-1 py-1.5">
          <Logo />
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold">Campaign Ops Agent</p>
              <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Portfolio prototype
              </p>
            </div>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Console</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton asChild isActive={pathname === item.to} tooltip={item.title}>
                    <Link to={item.to} onClick={() => setOpenMobile(false)}>
                      <item.icon aria-hidden />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                  {item.to === "/queue" && pending > 0 ? (
                    <SidebarMenuBadge aria-label={`${pending} pending demo review`}>
                      {pending}
                    </SidebarMenuBadge>
                  ) : null}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      {!collapsed && (
        <SidebarFooter>
          <IntegrationCard />
          <p className="px-1 pb-1 text-[11px] leading-snug text-muted-foreground">
            Independent learning prototype inspired by common ad operations patterns. All data is
            synthetic.
          </p>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (router) => router.location.pathname });
  const { reset } = useDemo();
  const local = useRouterState({
    select: ({ location }) =>
      location.pathname === "/" &&
      (location.search.workspace === "check" || location.search.workspace === "prepare"),
  });
  if (local) return <main className="min-h-screen bg-background text-foreground">{children}</main>;
  const title = NAV.find((item) => item.to === pathname)?.title ?? "Campaign Ops Agent";

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar pathname={pathname} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-sm">
            <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5 sm:px-5">
              <SidebarTrigger />
              <p
                className="min-w-0 flex-1 truncate font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                aria-hidden
              >
                {title}
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand-strong">
                <FlaskConical className="size-3.5" aria-hidden /> Demo mode
              </span>
              <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:inline-flex">
                <CalendarDays className="size-3.5" aria-hidden /> Demo date {formatDate(DEMO_DATE)}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  reset();
                  toast("Demo reset to its starting state");
                }}
              >
                <RotateCcw aria-hidden /> Reset demo
              </Button>
            </div>
            <p className="border-t border-border bg-muted/60 px-3 py-1 text-[11px] text-muted-foreground sm:px-5">
              <span className="font-medium text-foreground">Synthetic data</span> ·{" "}
              <span className="font-medium text-foreground">Demo simulation</span> · Synthetic
              integration test passed · 9 Dec 2026
            </p>
          </header>
          <main className="flex-1 px-3 py-4 sm:px-5 sm:py-5">
            <div className="mx-auto w-full max-w-6xl">{children}</div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

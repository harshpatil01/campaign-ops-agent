import { useState } from "react";
import { ChevronRight } from "lucide-react";

import { formatDate, formatMoney } from "@/features/campaign-ops/brief";
import { useDemo, type Booking } from "@/features/campaign-ops/store";
import { cn } from "@/lib/utils";

import { BookingDrawer } from "./booking-drawer";
import { StatusBadge } from "./status";

export function QueueTable({
  bookings,
  compact = false,
}: {
  bookings: Booking[];
  compact?: boolean;
}) {
  const { state } = useDemo();
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr className="border-b border-border">
              {!compact && (
                <th scope="col" className="px-4 py-2 font-medium">
                  Booking
                </th>
              )}
              <th scope="col" className={cn("py-2 font-medium", compact ? "px-4" : "px-2")}>
                Campaign
              </th>
              <th scope="col" className="hidden px-2 py-2 font-medium md:table-cell">
                Flight
              </th>
              <th scope="col" className="hidden px-2 py-2 text-right font-medium sm:table-cell">
                Budget
              </th>
              <th
                scope="col"
                className={cn("hidden px-2 py-2 font-medium lg:table-cell", compact && "lg:hidden")}
              >
                Checks
              </th>
              <th scope="col" className="px-2 py-2 font-medium">
                Status
              </th>
              <th scope="col" className="w-8 px-2 py-2">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {bookings.map((booking) => {
              const passed = booking.checks.filter((check) => check.status === "pass").length;
              return (
                <tr
                  key={booking.id}
                  onClick={() => setOpenId(booking.id)}
                  className="group cursor-pointer transition-colors hover:bg-accent/60"
                >
                  {!compact && (
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-muted-foreground">
                      {booking.id}
                    </td>
                  )}
                  <td className={cn("py-2.5", compact ? "px-4" : "px-2")}>
                    <button
                      type="button"
                      aria-label={`Open ${booking.id} ${booking.brief.client ?? ""} details`}
                      className="rounded text-left outline-hidden sm:whitespace-nowrap focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="block font-medium">{booking.brief.client}</span>
                      <span className="block text-xs text-muted-foreground">
                        {compact ? `${booking.id} · ` : ""}
                        {booking.brief.campaign}
                      </span>
                    </button>
                  </td>
                  <td className="hidden whitespace-nowrap px-2 py-2.5 text-muted-foreground md:table-cell">
                    {compact
                      ? formatDate(booking.brief.startDate).slice(0, 6)
                      : formatDate(booking.brief.startDate)}{" "}
                    – {formatDate(booking.brief.endDate)}
                  </td>
                  <td className="hidden whitespace-nowrap px-2 py-2.5 text-right font-mono text-xs sm:table-cell">
                    {formatMoney(booking.brief.currency, booking.brief.budget)}
                  </td>
                  <td
                    className={cn(
                      "hidden whitespace-nowrap px-2 py-2.5 text-muted-foreground lg:table-cell",
                      compact && "lg:hidden",
                    )}
                  >
                    {passed}/{booking.checks.length} passed
                  </td>
                  <td className="px-2 py-2.5">
                    <StatusBadge status={booking.status} />
                  </td>
                  <td className="px-2 py-2.5 text-muted-foreground">
                    <ChevronRight
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <BookingDrawer key={state.epoch} bookingId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}

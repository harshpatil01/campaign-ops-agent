import { useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatMoney } from "@/features/campaign-ops/brief";
import { useDemo, type Booking } from "@/features/campaign-ops/store";

import { ChecksList, ExtractedFields } from "./checks";
import { StatusBadge, SyntheticTag } from "./status";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-lg border border-border">
      <h3 className="border-b border-border bg-muted/60 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Review({ booking }: { booking: Booking }) {
  const { approve, reject } = useDemo();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  if (booking.status !== "pending") {
    return (
      <div className="rounded-lg border border-border bg-muted/50 px-4 py-3 text-sm">
        <p className="font-medium">
          {booking.status === "approved" ? "Demo approved" : "Demo rejected"} · {booking.decidedAt}
        </p>
        <p className="mt-0.5 text-muted-foreground">
          {booking.status === "approved"
            ? "Simulated approval recorded in this browser only."
            : booking.reviewNote
              ? `Review note: ${booking.reviewNote}`
              : "No review note."}
        </p>
      </div>
    );
  }

  if (rejecting) {
    return (
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          reject(booking.id, note);
          toast(`${booking.id} demo rejection simulated`);
        }}
      >
        <Label htmlFor="review-note">Review note (optional)</Label>
        <Textarea
          id="review-note"
          autoFocus
          rows={2}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Reason for the planner"
        />
        <div className="flex gap-2">
          <Button type="submit" variant="destructive" size="sm">
            Simulate reject
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setRejecting(false)}>
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        onClick={() => {
          approve(booking.id);
          toast(`${booking.id} demo approval simulated`);
        }}
      >
        <Check aria-hidden /> Simulate approve
      </Button>
      <Button variant="outline" onClick={() => setRejecting(true)}>
        <X aria-hidden /> Simulate reject
      </Button>
    </div>
  );
}

export function BookingDrawer({
  bookingId,
  onClose,
}: {
  bookingId: string | null;
  onClose: () => void;
}) {
  const { state } = useDemo();
  const booking = state.bookings.find((item) => item.id === bookingId) ?? null;

  return (
    <Sheet open={booking !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="paper w-full gap-0 overflow-y-auto p-0 sm:max-w-xl">
        {booking ? (
          <>
            <SheetHeader className="space-y-2 border-b border-border px-5 py-4 text-left">
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <span className="font-mono text-xs text-muted-foreground">{booking.id}</span>
                <StatusBadge status={booking.status} />
                <SyntheticTag />
              </div>
              <SheetTitle className="font-display text-3xl font-normal leading-tight">{booking.brief.campaign}</SheetTitle>
              <SheetDescription>
                {booking.brief.client} · received {booking.receivedAt} · demo simulation
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-4 px-5 py-4">
              <Section title="Campaign facts">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-3 sm:grid-cols-3">
                  {[
                    ["Client", booking.brief.client],
                    ["Objective", booking.brief.objective],
                    ["Market", booking.brief.market],
                    [
                      "Flight",
                      `${formatDate(booking.brief.startDate)} – ${formatDate(booking.brief.endDate)}`,
                    ],
                    ["Budget", formatMoney(booking.brief.currency, booking.brief.budget)],
                    ["Placements", String(booking.brief.placements.length)],
                  ].map(([name, value]) => (
                    <div key={name} className="min-w-0">
                      <dt className="text-xs text-muted-foreground">{name}</dt>
                      <dd className="text-sm font-medium">{value ?? "—"}</dd>
                    </div>
                  ))}
                </dl>
              </Section>

              <Section title="Placements">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr className="border-b border-border">
                      <th scope="col" className="px-4 py-2 font-medium">
                        Placement
                      </th>
                      <th scope="col" className="px-2 py-2 font-medium">
                        Format
                      </th>
                      <th scope="col" className="px-4 py-2 text-right font-medium">
                        Budget
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {booking.brief.placements.map((placement) => (
                      <tr key={placement.name}>
                        <td className="px-4 py-2">{placement.name}</td>
                        <td className="px-2 py-2 text-muted-foreground">{placement.format}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-right font-mono text-xs">
                          {formatMoney(booking.brief.currency, placement.budget)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Section>

              <Section title="Extracted fields">
                <ExtractedFields brief={booking.brief} />
              </Section>

              <Section
                title={`Validation checks · ${booking.checks.filter((c) => c.status === "pass").length} of ${booking.checks.length} passed`}
              >
                <ChecksList checks={booking.checks} />
              </Section>
            </div>

            <div className="sticky bottom-0 border-t border-border bg-card px-5 py-4">
              <Review key={booking.id} booking={booking} />
              <p className="mt-2 text-xs text-muted-foreground">
                Sample review only. These actions do not read or update Google Sheets.
              </p>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

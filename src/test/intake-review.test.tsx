import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { DemoProvider, useDemo } from "@/features/campaign-ops/store";
import { Route } from "@/routes/intake";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => send }));
vi.mock("@/lib/n8n-intake.functions", () => ({ submitBrief: vi.fn() }));

const PROOF_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vRdP2dMOjvN_sy0PjnTJLfGGOKOU8rGvHQ0zohODIT5nLy-YiyrfcTrOYLXxDOpaxXhOisCHQY2ROiV/pubhtml?gid=0&single=true";

function SampleState() {
  const { state } = useDemo();
  return <output data-testid="sample-state">{JSON.stringify(state)}</output>;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  send.mockReset();
});

it("keeps the single sample booking separate after an accepted intake submission", async () => {
  vi.useFakeTimers();
  send.mockResolvedValue({ ok: true });
  const IntakePage = Route.options.component;
  if (!IntakePage) throw new Error("Intake page is missing");
  const { container } = render(
    <DemoProvider><IntakePage /><SampleState /></DemoProvider>,
  );
  const form = container.querySelector("form");
  if (!form) throw new Error("Intake form is missing");
  fireEvent.submit(form);
  for (let step = 0; step < 3; step += 1) {
    await act(async () => { await vi.advanceTimersByTimeAsync(750); });
  }
  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0]?.[0]?.data.text).toContain("Campaign: Winter Layers Launch");
  const state = JSON.parse(screen.getByTestId("sample-state").textContent ?? "{}");
  expect(state.bookings).toHaveLength(1);
  expect(state.bookings[0]).toMatchObject({ id: "BK-1041", status: "pending" });
  expect(state.activity).toHaveLength(1);

  const proofLink = screen.getByRole("link", { name: "View synthetic booking example" });
  expect(proofLink).toHaveAttribute("href", PROOF_URL);
  expect(proofLink).toHaveAttribute("target", "_blank");
  expect(proofLink).toHaveAttribute("rel", "noopener noreferrer");
});

it("does not show the synthetic proof link on blocked or failed submissions", async () => {
  vi.useFakeTimers();
  send.mockResolvedValue({ ok: false, reason: "unreachable" });
  const IntakePage = Route.options.component;
  if (!IntakePage) throw new Error("Intake page is missing");
  const { container } = render(
    <DemoProvider><IntakePage /></DemoProvider>,
  );

  // Failed delivery path
  const form = container.querySelector("form");
  if (!form) throw new Error("Intake form is missing");
  fireEvent.submit(form);
  for (let step = 0; step < 3; step += 1) {
    await act(async () => { await vi.advanceTimersByTimeAsync(750); });
  }
  expect(screen.getByText("Not submitted.")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "View synthetic booking example" })).toBeNull();

  // Blocked validation path
  fireEvent.click(screen.getByRole("button", { name: "Invalid sample" }));
  fireEvent.submit(form);
  for (let step = 0; step < 3; step += 1) {
    await act(async () => { await vi.advanceTimersByTimeAsync(750); });
  }
  expect(screen.getByText("Blocked at validation. Not submitted.")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "View synthetic booking example" })).toBeNull();
});

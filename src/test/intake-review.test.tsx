import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { DemoProvider, useDemo } from "@/features/campaign-ops/store";
import { Route } from "@/routes/intake";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => send }));
vi.mock("@/lib/n8n-intake.functions", () => ({ submitBrief: vi.fn() }));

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
});

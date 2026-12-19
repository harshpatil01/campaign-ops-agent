import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { DemoProvider, useDemo } from "@/features/campaign-ops/store";
import { Route } from "@/routes/intake";

function SampleState() {
  const { state } = useDemo();
  return <output data-testid="sample-state">{JSON.stringify(state)}</output>;
}

const LINK = { name: "Open public campaign log" };
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("keeps offline sample playback and replay isolated from delivery and queue state", async () => {
  vi.useFakeTimers();
  const send = vi.fn();
  vi.stubGlobal("fetch", send);
  const IntakePage = Route.options.component;
  if (!IntakePage) throw new Error("Intake page is missing");
  render(
    <DemoProvider>
      <IntakePage />
      <SampleState />
    </DemoProvider>,
  );
  const initialState = screen.getByTestId("sample-state").textContent;
  expect(screen.queryByText(/Live workflow|Submit brief/i)).toBeNull();
  expect(screen.getByLabelText(/Client/)).toHaveValue("Fjord & Field");
  expect(screen.getByLabelText(/KPI/)).toHaveValue("1,200,000 impressions and target CTR of 0.8%");
  expect(screen.getByLabelText(/Additional notes/)).toHaveValue("");
  for (let replay = 0; replay < 2; replay += 1) {
    fireEvent.click(
      screen.getByRole("button", {
        name: replay === 0 ? "Play sample walkthrough" : "Replay walkthrough",
      }),
    );
    for (let step = 0; step < 3; step += 1) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(900);
      });
    }
    expect(screen.getByText("Owner review pending · simulated")).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
    expect(screen.getByTestId("sample-state").textContent).toBe(initialState);
    expect(screen.getByRole("link", { name: /Explore the demo queue/ })).toHaveAttribute(
      "href",
      "/queue",
    );
    expect(screen.queryByRole("link", LINK)).toBeNull();
    expect(screen.queryByText(/Submission ID/)).toBeNull();
    expect(screen.queryByText("Added to the public demo log")).toBeNull();
  }
  fireEvent.change(screen.getByLabelText(/Total budget/), { target: { value: "1" } });
  fireEvent.click(screen.getByRole("button", { name: "Play sample walkthrough" }));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(900);
  });
  expect(screen.getByRole("alert")).toHaveTextContent("Blocked at validation.");
  expect(screen.queryByText("Owner review pending · simulated")).toBeNull();
  expect(send).not.toHaveBeenCalled();
  expect(screen.getByTestId("sample-state").textContent).toBe(initialState);
  fireEvent.click(screen.getByRole("button", { name: "Restore Fjord & Field sample" }));
  fireEvent.change(screen.getByLabelText(/Client/), { target: { value: "Edited sample" } });
  fireEvent.change(screen.getByLabelText(/Additional notes/), {
    target: { value: "Edited notes" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Play sample walkthrough" }));
  expect(screen.getByText("Extracted fields")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Restore Fjord & Field sample" }));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(4000);
  });
  expect(screen.getByLabelText(/Client/)).toHaveValue("Fjord & Field");
  expect(screen.getByLabelText(/Additional notes/)).toHaveValue("");
  expect(screen.getByLabelText(/Total budget/)).toHaveValue(48000);
  expect(screen.queryByText("Extracted fields")).toBeNull();
  expect(screen.queryByText("Validation checks")).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("button", { name: "Play sample walkthrough" })).toBeEnabled();
  expect(send).not.toHaveBeenCalled();
  expect(screen.getByTestId("sample-state").textContent).toBe(initialState);
});

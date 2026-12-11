import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { DemoProvider, useDemo } from "@/features/campaign-ops/store";
import { Route } from "@/routes/intake";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => send }));
vi.mock("@/lib/n8n-intake.functions", () => ({ submitBrief: vi.fn() }));

const LOG_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vRdP2dMOjvN_sy0PjnTJLfGGOKOU8rGvHQ0zohODIT5nLy-YiyrfcTrOYLXxDOpaxXhOisCHQY2ROiV/pubhtml?gid=0&single=true";

function SampleState() {
  const { state } = useDemo();
  return <output data-testid="sample-state">{JSON.stringify(state)}</output>;
}

const LINK = { name: "Open public campaign log" };
const consent = () => fireEvent.click(screen.getByRole("checkbox", { name: /public demo log/ }));
const runSteps = async () => {
  for (let step = 0; step < 3; step += 1) {
    await act(async () => { await vi.advanceTimersByTimeAsync(750); });
  }
};

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  send.mockReset();
});

it("keeps offline sample playback and replay isolated from delivery and queue state", async () => {
  vi.useFakeTimers();
  const IntakePage = Route.options.component;
  if (!IntakePage) throw new Error("Intake page is missing");
  render(<DemoProvider><IntakePage /><SampleState /></DemoProvider>);
  const initialState = screen.getByTestId("sample-state").textContent;
  fireEvent.click(screen.getByRole("button", { name: "Explore sample" }));
  expect(screen.getByLabelText(/Client/)).toHaveValue("Fjord & Field");
  expect(screen.getByLabelText(/KPI/)).toHaveValue("1,200,000 impressions and target CTR of 0.8%");
  expect(screen.getByLabelText(/Additional notes/)).toHaveValue("");
  for (let replay = 0; replay < 2; replay += 1) {
    fireEvent.click(screen.getByRole("button", {
      name: replay === 0 ? "Play sample walkthrough" : "Replay walkthrough",
    }));
    for (let step = 0; step < 3; step += 1) {
      await act(async () => { await vi.advanceTimersByTimeAsync(900); });
    }
    expect(screen.getByText("Owner review pending · simulated")).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
    expect(screen.getByTestId("sample-state").textContent).toBe(initialState);
    expect(screen.queryByRole("link", LINK)).toBeNull();
    expect(screen.queryByText(/Submission ID/)).toBeNull();
    expect(screen.queryByText("Added to the public demo log")).toBeNull();
  }
  fireEvent.change(screen.getByLabelText(/Total budget/), { target: { value: "1" } });
  fireEvent.click(screen.getByRole("button", { name: "Play sample walkthrough" }));
  await act(async () => { await vi.advanceTimersByTimeAsync(900); });
  expect(screen.getByRole("alert")).toHaveTextContent("Blocked at validation.");
  expect(screen.queryByText("Owner review pending · simulated")).toBeNull();
  expect(send).not.toHaveBeenCalled();
  expect(screen.getByTestId("sample-state").textContent).toBe(initialState);
  fireEvent.click(screen.getByRole("button", { name: "Restore Fjord & Field sample" }));
  fireEvent.change(screen.getByLabelText(/Client/), { target: { value: "Edited sample" } });
  fireEvent.change(screen.getByLabelText(/Additional notes/), { target: { value: "Edited notes" } });
  fireEvent.click(screen.getByRole("button", { name: "Play sample walkthrough" }));
  expect(screen.getByText("Extracted fields")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Restore Fjord & Field sample" }));
  await act(async () => { await vi.advanceTimersByTimeAsync(4000); });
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

it("keeps the single sample booking separate after an accepted intake submission", async () => {
  vi.useFakeTimers();
  send.mockResolvedValue({ ok: true, submissionId: "SUB-0007", publicLog: true });
  const IntakePage = Route.options.component;
  if (!IntakePage) throw new Error("Intake page is missing");
  const { container } = render(
    <DemoProvider><IntakePage /><SampleState /></DemoProvider>,
  );
  const form = container.querySelector("form");
  if (!form) throw new Error("Intake form is missing");
  // Rule: nothing runs or is sent until the consent box is ticked.
  expect(screen.getByRole("button", { name: "Run demo workflow" })).toBeDisabled();
  fireEvent.submit(form);
  await runSteps();
  expect(send).not.toHaveBeenCalled();

  consent();
  fireEvent.submit(form);
  await runSteps();
  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0]?.[0]?.data.publicLogConsent).toBe(true);
  expect(send.mock.calls[0]?.[0]?.data.text).toContain("Campaign: Winter Layers Launch");
  const state = JSON.parse(screen.getByTestId("sample-state").textContent ?? "{}");
  expect(state.bookings).toHaveLength(1);
  expect(state.bookings[0]).toMatchObject({ id: "BK-1041", status: "pending" });
  expect(state.activity).toHaveLength(1);

  expect(screen.getByText("Added to the public demo log")).toBeInTheDocument();
  expect(screen.getByText("SUB-0007")).toBeInTheDocument();
  expect(screen.getByText(/Winter Layers Launch · EUR 48,000/)).toBeInTheDocument();
  const proofLink = screen.getByRole("link", LINK);
  expect(proofLink).toHaveAttribute("href", LOG_URL);
  expect(proofLink).toHaveAttribute("target", "_blank");
  expect(proofLink).toHaveAttribute("rel", "noopener noreferrer");
});

it("never shows blocked or failed submissions as added to the public log", async () => {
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
  consent();
  fireEvent.submit(form);
  await runSteps();
  expect(screen.getByText("Not submitted.")).toBeInTheDocument();
  expect(screen.queryByText("Added to the public demo log")).toBeNull();
  expect(screen.queryByRole("link", LINK)).toBeNull();

  // Blocked validation path
  fireEvent.click(screen.getByRole("button", { name: "Invalid sample" }));
  fireEvent.submit(form);
  await runSteps();
  expect(screen.queryByText("Added to the public demo log")).toBeNull();
  expect(screen.getByText("Blocked at validation. Not submitted.")).toBeInTheDocument();
  expect(screen.queryByRole("link", LINK)).toBeNull();
});

it("does not claim the public log when the workflow response does not confirm it", async () => {
  vi.useFakeTimers();
  send.mockResolvedValue({ ok: true, submissionId: null, publicLog: false });
  const IntakePage = Route.options.component;
  if (!IntakePage) throw new Error("Intake page is missing");
  const { container } = render(<DemoProvider><IntakePage /></DemoProvider>);
  const form = container.querySelector("form");
  if (!form) throw new Error("Intake form is missing");
  consent();
  fireEvent.submit(form);
  await runSteps();
  expect(screen.getByText("Submission accepted", { selector: "p.font-semibold" })).toBeInTheDocument();
  expect(screen.queryByText("Added to the public demo log")).toBeNull();
  expect(screen.queryByRole("link", LINK)).toBeNull();
});

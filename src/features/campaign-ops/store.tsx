import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";

import {
  DEMO_DATE,
  formatDate,
  VALID_SAMPLE,
  parseBrief,
  validateBrief,
  type ExtractedBrief,
  type ValidationCheck,
} from "./brief";

export type BookingStatus = "pending" | "approved" | "rejected";

export interface Booking {
  id: string;
  brief: ExtractedBrief;
  checks: ValidationCheck[];
  status: BookingStatus;
  receivedAt: string;
  decidedAt: string | null;
  reviewNote: string | null;
}

export type ActivityKind = "queued" | "blocked" | "approved" | "rejected";

export interface ActivityEntry {
  id: number;
  time: string;
  kind: ActivityKind;
  title: string;
  detail: string;
}

export interface DemoState {
  bookings: Booking[];
  activity: ActivityEntry[];
  nextBookingNumber: number;
  nextActivityId: number;
  clockMinutes: number;
  blockedCount: number;
  epoch: number;
}

export type DemoAction =
  | { type: "queue"; brief: ExtractedBrief; checks: ValidationCheck[] }
  | { type: "blocked"; brief: ExtractedBrief; checks: ValidationCheck[] }
  | { type: "approve"; id: string }
  | { type: "reject"; id: string; note: string }
  | { type: "reset" };

function stamp(minutes: number): string {
  const hh = String(Math.floor(minutes / 60) % 24).padStart(2, "0");
  const mm = String(minutes % 60).padStart(2, "0");
  return `${formatDate(DEMO_DATE).slice(0, 6)} · ${hh}:${mm}`;
}

function label(brief: ExtractedBrief): string {
  return `${brief.client ?? "Unknown client"} · ${brief.campaign ?? "Untitled campaign"}`;
}

function seedBooking(
  id: string,
  text: string,
  status: BookingStatus,
  received: number,
  decided: number | null,
  reviewNote: string | null,
): Booking {
  const brief = parseBrief(text);
  return {
    id,
    brief,
    checks: validateBrief(brief, { demoDate: DEMO_DATE }),
    status,
    receivedAt: stamp(received),
    decidedAt: decided === null ? null : stamp(decided),
    reviewNote,
  };
}

// Exactly one seeded booking: the synthetic Fjord & Field brief, pending human review.
const SEED_BOOKINGS: Booking[] = [
  seedBooking("BK-1041", VALID_SAMPLE, "pending", 9 * 60 + 18, null, null),
];

const SEED_ACTIVITY: ActivityEntry[] = [
  {
    id: 1,
    time: stamp(9 * 60 + 18),
    kind: "queued",
    title: "BK-1041 queued for review",
    detail: `${label(SEED_BOOKINGS[0]?.brief ?? parseBrief(VALID_SAMPLE))} · 7 of 7 checks passed`,
  },
];

export function createInitialState(epoch = 0): DemoState {
  return {
    bookings: SEED_BOOKINGS,
    activity: SEED_ACTIVITY,
    nextBookingNumber: 1042,
    nextActivityId: 2,
    clockMinutes: 9 * 60 + 30,
    blockedCount: 0,
    epoch,
  };
}

function withActivity(
  state: DemoState,
  kind: ActivityKind,
  title: string,
  detail: string,
): Pick<DemoState, "activity" | "nextActivityId" | "clockMinutes"> {
  return {
    activity: [
      { id: state.nextActivityId, time: stamp(state.clockMinutes), kind, title, detail },
      ...state.activity,
    ],
    nextActivityId: state.nextActivityId + 1,
    clockMinutes: state.clockMinutes + 4,
  };
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  switch (action.type) {
    case "queue": {
      // Rule: only briefs that pass every check may enter the queue.
      if (action.checks.some((check) => check.status === "fail")) return state;
      const id = `BK-${state.nextBookingNumber}`;
      const booking: Booking = {
        id,
        brief: action.brief,
        checks: action.checks,
        status: "pending",
        receivedAt: stamp(state.clockMinutes),
        decidedAt: null,
        reviewNote: null,
      };
      return {
        ...state,
        bookings: [booking, ...state.bookings],
        nextBookingNumber: state.nextBookingNumber + 1,
        ...withActivity(
          state,
          "queued",
          `${id} queued for review`,
          `${label(action.brief)} · ${action.checks.length} of ${action.checks.length} checks passed`,
        ),
      };
    }
    case "blocked": {
      const failed = action.checks.filter((check) => check.status === "fail").length;
      return {
        ...state,
        blockedCount: state.blockedCount + 1,
        ...withActivity(
          state,
          "blocked",
          "Brief blocked at validation",
          `${label(action.brief)} · ${failed} ${failed === 1 ? "issue" : "issues"}, not queued`,
        ),
      };
    }
    case "approve":
    case "reject": {
      const target = state.bookings.find((booking) => booking.id === action.id);
      if (!target || target.status !== "pending") return state;
      const note = action.type === "reject" ? action.note.trim() : "";
      const status: BookingStatus = action.type === "approve" ? "approved" : "rejected";
      return {
        ...state,
        bookings: state.bookings.map((booking) =>
          booking.id === action.id
            ? { ...booking, status, decidedAt: stamp(state.clockMinutes), reviewNote: note || null }
            : booking,
        ),
        ...withActivity(
          state,
          status,
          `${target.id} ${status}`,
          action.type === "approve"
            ? `${label(target.brief)} · Reviewer sign-off`
            : `${label(target.brief)} · ${note ? `Note: ${note}` : "No review note"}`,
        ),
      };
    }
    case "reset":
      return createInitialState(state.epoch + 1);
  }
}

interface DemoApi {
  state: DemoState;
  queueBrief: (brief: ExtractedBrief, checks: ValidationCheck[]) => string;
  recordBlocked: (brief: ExtractedBrief, checks: ValidationCheck[]) => void;
  approve: (id: string) => void;
  reject: (id: string, note: string) => void;
  reset: () => void;
}

const DemoContext = createContext<DemoApi | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(demoReducer, 0, createInitialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  const queueBrief = useCallback((brief: ExtractedBrief, checks: ValidationCheck[]) => {
    const id = `BK-${stateRef.current.nextBookingNumber}`;
    dispatch({ type: "queue", brief, checks });
    return id;
  }, []);
  const recordBlocked = useCallback(
    (brief: ExtractedBrief, checks: ValidationCheck[]) =>
      dispatch({ type: "blocked", brief, checks }),
    [],
  );
  const approve = useCallback((id: string) => dispatch({ type: "approve", id }), []);
  const reject = useCallback(
    (id: string, note: string) => dispatch({ type: "reject", id, note }),
    [],
  );
  const reset = useCallback(() => dispatch({ type: "reset" }), []);

  const value = useMemo<DemoApi>(
    () => ({
      state,
      queueBrief,
      recordBlocked,
      approve,
      reject,
      reset,
    }),
    [state, queueBrief, recordBlocked, approve, reject, reset],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoApi {
  const api = useContext(DemoContext);
  if (!api) throw new Error("useDemo must be used inside DemoProvider");
  return api;
}

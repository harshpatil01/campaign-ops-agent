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
  briefKey,
  formatDate,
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
    checks: validateBrief(brief, { demoDate: DEMO_DATE, existingKeys: [] }),
    status,
    receivedAt: stamp(received),
    decidedAt: decided === null ? null : stamp(decided),
    reviewNote,
  };
}

const SEED_BOOKINGS: Booking[] = [
  seedBooking(
    "BK-1041",
    `Client: Fjord & Field
Campaign: Autumn Trail Collection
Objective: Awareness
Market: Nordics
Flight: 2026-09-14 to 2026-10-11
Budget: EUR 48,000
Placements:
- Homepage billboard | Display 970x250 | EUR 24,000
- Category sponsored tiles | Native tile | EUR 14,000
- Pre-roll video | Video 15s | EUR 10,000`,
    "pending",
    9 * 60 + 18,
    null,
    null,
  ),
  seedBooking(
    "BK-1040",
    `Client: Kestrel Lane Coffee
Campaign: Cold Brew Subscription Launch
Objective: Conversions
Market: Benelux
Flight: 2026-09-07 to 2026-09-27
Budget: EUR 18,500
Placements:
- Sidebar MPU | Display 300x250 | EUR 8,500
- In-feed sponsored tile | Native tile | EUR 10,000`,
    "approved",
    8 * 60 + 41,
    9 * 60 + 5,
    null,
  ),
  seedBooking(
    "BK-1039",
    `Client: Marlow & Pine
Campaign: Home Office Refresh
Objective: Consideration
Market: DACH
Flight: 2026-09-21 to 2026-10-04
Budget: EUR 12,000
Placements:
- Homepage billboard | Display 970x250 | EUR 12,000`,
    "rejected",
    8 * 60 + 30,
    8 * 60 + 52,
    "Single placement only. Planner to confirm the split.",
  ),
];

const SEED_ACTIVITY: ActivityEntry[] = [
  {
    id: 3,
    time: stamp(9 * 60 + 18),
    kind: "queued",
    title: "BK-1041 queued for review",
    detail: "Fjord & Field · Autumn Trail Collection · 8 of 8 checks passed",
  },
  {
    id: 2,
    time: stamp(9 * 60 + 5),
    kind: "approved",
    title: "BK-1040 approved",
    detail: "Kestrel Lane Coffee · Cold Brew Subscription Launch",
  },
  {
    id: 1,
    time: stamp(8 * 60 + 52),
    kind: "rejected",
    title: "BK-1039 rejected",
    detail:
      "Marlow & Pine · Home Office Refresh · Note: Single placement only. Planner to confirm the split.",
  },
];

export function createInitialState(epoch = 0): DemoState {
  return {
    bookings: SEED_BOOKINGS,
    activity: SEED_ACTIVITY,
    nextBookingNumber: 1042,
    nextActivityId: 4,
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
  existingKeys: string[];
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
      existingKeys: state.bookings.map((booking) => briefKey(booking.brief)),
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

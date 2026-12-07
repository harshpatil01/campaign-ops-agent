import { CheckCircle2, XCircle } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  briefFields,
  type ExtractedBrief,
  type ValidationCheck,
} from "@/features/campaign-ops/brief";

export function ChecksList({ checks }: { checks: ValidationCheck[] }) {
  return (
    <ul className="divide-y divide-border">
      {checks.map((check) => {
        const pass = check.status === "pass";
        return (
          <li
            key={check.id}
            className={cn("flex items-start gap-2.5 px-4 py-2", !pass && "bg-danger-soft/50")}
          >
            {pass ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden />
            ) : (
              <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
            )}
            <div className="min-w-0">
              <p className="text-sm">
                <span className="sr-only">{pass ? "Passed: " : "Failed: "}</span>
                {check.label}
              </p>
              <p
                className={cn(
                  "text-xs",
                  pass ? "text-muted-foreground" : "font-medium text-destructive",
                )}
              >
                {check.detail}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function ExtractedFields({ brief }: { brief: ExtractedBrief }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-3 sm:grid-cols-4">
      {briefFields(brief).map((field) => (
        <div key={field.label} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{field.label}</dt>
          <dd
            className={cn(
              "truncate text-sm font-medium",
              field.value === null && "text-destructive",
            )}
          >
            {field.value ?? "Not found"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

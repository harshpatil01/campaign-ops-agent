import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { MAX_BRIEF_LENGTH } from "@/features/campaign-ops/delivery";

import { N8N_TOKEN_SECRET, forwardBrief } from "./n8n-intake.server";

const input = z.object({
  text: z.string().trim().min(1).max(MAX_BRIEF_LENGTH),
  publicLogConsent: z.boolean().optional(),
});

export const submitBrief = createServerFn({ method: "POST" })
  .inputValidator((data) => input.parse(data))
  .handler(async ({ data }) => 
    forwardBrief(data.text, {
      token: process.env[N8N_TOKEN_SECRET],
      publicLogConsent: data.publicLogConsent === true,
    }),
  );

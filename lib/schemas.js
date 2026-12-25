import { z } from "zod";

export const roomIdSchema = z.string().regex(/^[A-Z0-9]{6,12}$/);
export const playerNameSchema = z.string().trim().min(1).max(32).regex(/^[\p{L}\p{N} _.'-]+$/u);
export const betSchema = z.number().int().min(1).max(1000000);
export const numbersSchema = z.array(z.number().int().min(0).max(9)).length(3)
  .refine((numbers) => new Set(numbers).size === 3, "Choose three different numbers");
export const joinSchema = z.object({ playerName: playerNameSchema, betAmount: betSchema, selectedNumbers: numbersSchema });
export const selectionSchema = z.object({ selectedNumbers: numbersSchema });
export const roomCreateSchema = z.object({ password: z.string().min(1).max(64) });
export const requestDecisionSchema = z.object({ decision: z.enum(["approve", "reject"]) });
export const nextRoundInviteDecisionSchema = z.object({ decision: z.enum(["accept", "decline"]) });
export const actionSchema = z.object({ action: z.enum(["lock", "generate", "reset", "delete"]), roundNumber: z.number().int().min(1).optional() });

export async function parseJson(request, schema) {
  const body = await request.json();
  return schema.parse(body);
}

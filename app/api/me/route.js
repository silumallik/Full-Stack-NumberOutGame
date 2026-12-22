import { api, json } from "@/lib/http";

export const runtime = "nodejs";
export const GET = api(async (_request, _context, userId) => json({ userId }));

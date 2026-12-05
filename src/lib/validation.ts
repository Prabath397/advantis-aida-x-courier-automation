import { z } from "zod";

export const pickupSchema = z.object({
  account: z.string().min(1), addressTitle: z.string().optional(), address1: z.string().min(1),
  address2: z.string().optional(), address3: z.string().optional(), address4: z.string().optional(),
  city: z.string().min(1), facility: z.string().min(1), contact: z.string().min(1), phone1: z.string().min(7),
  phone2: z.string().optional(), from: z.string().datetime(), to: z.string().datetime(),
  type: z.string().default("CUSTOMER SERVICE CALL"), billing: z.string().default("SENDER PAYS (PP)"),
  items: z.coerce.number().int().nonnegative(), weight: z.coerce.number().positive(),
  vehicle: z.enum(["BY FOOT","BICYCLE","MOTOR BIKE","THREE WHEELER","VAN","SMALL LORRY","LARGE LORRY"]),
  notesCount: z.coerce.number().int().nonnegative(), notes: z.string().optional(), staffNotes: z.string().optional(),
}).refine(v => new Date(v.to) > new Date(v.from), { path: ["to"], message: "End must be after start" });

export function generatePickupReference() { return String(Math.floor(100000 + Math.random() * 900000)); }

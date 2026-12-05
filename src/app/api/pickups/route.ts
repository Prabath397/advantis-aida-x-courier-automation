import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { assertLocalMailControl } from "@/lib/gmail";
import { connectDatabase } from "@/lib/mongodb";
import { Assignment, Courier, Pickup, PickupFacility } from "@/models";
import { Account } from "@/models";
import { schedulePendingEmailPickups } from "@/lib/email-automation";
import { isAuthenticatedRequest } from "@/lib/session";

export const runtime = "nodejs";

const createSchema = z.object({
  account: z.string().trim().min(1), city: z.string().trim().min(1), facility: z.string().trim().min(1),
  contact: z.string().trim().min(1), phone: z.string().trim().min(1), address: z.string().trim().min(1),
  from: z.string().datetime(), to: z.string().datetime(), items: z.coerce.number().int().positive(),
  weight: z.coerce.number().positive(), vehicle: z.string().optional(), notes: z.string().optional(), staffNotes: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    assertLocalMailControl(request);
    await connectDatabase();
    const rows = await Pickup.find({}).sort({ createdAt: -1 }).limit(200).lean();
    const facilityIds = rows.map((row) => row.facilityId).filter(Boolean);
    const facilities = facilityIds.length ? await PickupFacility.find({ _id: { $in: facilityIds } }).select("name code").lean() : [];
    const facilityById = new Map(facilities.map((facility) => [String(facility._id), facility]));
    const pickupIds = rows.map((row) => row._id);
    const assignments = pickupIds.length ? await Assignment.find({ pickupId: { $in: pickupIds }, status: "SCHEDULED" }).sort({ scheduledAt: 1 }).lean() : [];
    const courierIds = assignments.map((assignment) => assignment.courierId).filter(Boolean);
    const couriers = courierIds.length ? await Courier.find({ _id: { $in: courierIds } }).select("name code").lean() : [];
    const courierById = new Map(couriers.map((courier) => [String(courier._id), courier]));
    const assignmentByPickup = new Map(assignments.map((assignment) => [String(assignment.pickupId), assignment]));
    return NextResponse.json(rows.map((row) => {
      const assignment = assignmentByPickup.get(String(row._id));
      const courier = assignment ? courierById.get(String(assignment.courierId)) : null;
      const facility = row.facilityId ? facilityById.get(String(row.facilityId)) : null;
      const time = (value: Date | undefined) => value ? new Intl.DateTimeFormat("en-LK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Colombo" }).format(value) : "";
      const start = time(row.from), end = time(row.to);
      return { id: row.reference || String(row._id), account: row.accountName || "Unmatched account", contact: row.contact || "", phone: row.phone || "", address: row.address || "", facility: facility?.name || facility?.code || row.city || "—", date: [start, end].filter(Boolean).join(" – "), added: time(row.createdAt), by: row.source === "email" ? "Email Automation" : "Operations", courier: courier?.name || courier?.code, scheduled: time(assignment?.scheduledAt), status: row.status || "PENDING", demo: row.source === "demo" };
    }));
  } catch (error) {
    if (process.env.NODE_ENV === "development") console.error("GET /api/pickups: unable to load pickup records", error);
    return NextResponse.json({ error: "Could not load saved pickups. Check MongoDB connectivity." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isAuthenticatedRequest(request)) return NextResponse.json({ error: "Sign in to use ProjectCourier." }, { status: 401 });
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    const input = createSchema.parse(await request.json());
    const from = new Date(input.from), to = new Date(input.to);
    if (from <= new Date() || to <= from) return NextResponse.json({ error: "Choose a future pickup window with an end time after its start." }, { status: 400 });
    await connectDatabase();

    const match = input.account.match(/^\s*([A-Z0-9_-]+)\s*-\s*(.+?)\s*$/i);
    const cash = /^(cash|cash pickup)$/i.test(input.account) || match?.[1].toUpperCase() === "CASH";
    const account = cash
      ? await Account.findOneAndUpdate({ code: "CASH" }, { $setOnInsert: { code: "CASH", name: "Cash Pickup", active: true } }, { upsert: true, new: true })
      : match ? await Account.findOne({ active: true, code: match[1] }) : await Account.findOne({ active: true, name: input.account });
    if (!account) return NextResponse.json({ error: "That account is not configured in Administration → Accounts. Add it there, then try again." }, { status: 400 });

    const facility = await PickupFacility.findOne({ active: true, $or: [
      { name: { $regex: `^${input.facility.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } },
      { code: input.facility }, { city: { $regex: `^${input.city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } },
    ] });
    if (!facility) return NextResponse.json({ error: "That pickup facility is not configured. Add or select an active facility under Administration → Pickup Facilities." }, { status: 400 });

    const reference = `PC${new Date().toISOString().slice(0, 10).replace(/-/g, "")}${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const pickup = await Pickup.create({ reference, idempotencyKey: `manual:${reference}`, accountId: account._id, accountName: account.name, city: input.city, facilityId: facility._id, branchId: facility.branchId, contact: input.contact, phone: input.phone, address: input.address, from, to, items: input.items, weight: input.weight, vehicle: input.vehicle, notes: input.notes, staffNotes: input.staffNotes, status: "PENDING", source: "manual" });
    await schedulePendingEmailPickups();
    const current = await Pickup.findById(pickup._id).select("status").lean() as unknown as { status?: string } | null;
    return NextResponse.json({ id: pickup.reference, status: current?.status || pickup.status }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues.map(issue => issue.message).join("; ") }, { status: 400 });
    if (process.env.NODE_ENV === "development") console.error("POST /api/pickups failed", error);
    return NextResponse.json({ error: "Could not save pickup. Check MongoDB connectivity and the selected account/facility." }, { status: 503 });
  }
}

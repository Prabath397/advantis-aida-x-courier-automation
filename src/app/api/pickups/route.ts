import { NextRequest, NextResponse } from "next/server";
import { assertLocalMailControl } from "@/lib/gmail";
import { connectDatabase } from "@/lib/mongodb";
import { Assignment, Courier, Pickup, PickupFacility } from "@/models";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    assertLocalMailControl(request.url);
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

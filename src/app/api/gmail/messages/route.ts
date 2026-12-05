import { NextRequest, NextResponse } from "next/server";
import { assertLocalMailControl } from "@/lib/gmail";
import { connectDatabase } from "@/lib/mongodb";
import { Assignment, Courier, Email, EmailAnalysis, Pickup } from "@/models";

export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  try {
    assertLocalMailControl(request.url);
    await connectDatabase();
    const emails = await Email.find({ demo: false }).sort({ receivedAt: -1 }).limit(100).lean();
    const emailIds = emails.map((email) => email._id);
    const analyses = await EmailAnalysis.find({ emailId: { $in: emailIds } }).lean();
    const byEmail = new Map(analyses.map((a) => [String(a.emailId), a]));
    const pickups = await Pickup.find({ emailId: { $in: emailIds } }).select("_id emailId reference status").lean();
    const byPickupEmail = new Map(pickups.map((pickup) => [String(pickup.emailId), pickup]));
    const pickupIds = pickups.map((pickup) => pickup._id);
    const assignments = pickupIds.length ? await Assignment.find({ pickupId: { $in: pickupIds }, status: "SCHEDULED" }).select("pickupId courierId").lean() : [];
    const courierIds = assignments.map((assignment) => assignment.courierId).filter(Boolean);
    const couriers = courierIds.length ? await Courier.find({ _id: { $in: courierIds } }).select("name code").lean() : [];
    const courierById = new Map(couriers.map((courier) => [String(courier._id), courier]));
    const assignmentByPickup = new Map(assignments.map((assignment) => [String(assignment.pickupId), courierById.get(String(assignment.courierId)) || null]));
    return NextResponse.json(emails.map((email) => {
      const pickup = byPickupEmail.get(String(email._id));
      return { id: String(email._id), from: email.from, senderName: email.senderName, subject: email.subject, receivedAt: email.receivedAt, bodyText: email.bodyText, status: email.status, processingError: email.processingError, analysis: byEmail.get(String(email._id)) || null, pickup: pickup ? { reference: pickup.reference, status: pickup.status, courier: assignmentByPickup.get(String(pickup._id)) } : null };
    }));
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load inbox." }, { status: 503 }); }
}

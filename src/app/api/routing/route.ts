import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { z } from "zod";
import { assertLocalMailControl, assertSameOrigin } from "@/lib/gmail";
import { schedulePendingEmailPickups } from "@/lib/email-automation";
import { Branch, Courier, PickupFacility } from "@/models";
import { connectDatabase } from "@/lib/mongodb";

export const runtime = "nodejs";

const branchSchema = z.object({ type: z.literal("branch"), code: z.string().trim().min(1), name: z.string().trim().min(1), city: z.string().trim().min(1), serviceCities: z.array(z.string().trim().min(1)) });
const facilitySchema = z.object({ type: z.literal("facility"), code: z.string().trim().min(1), name: z.string().trim().min(1), city: z.string().trim().min(1), branchId: z.string().refine(Types.ObjectId.isValid) });
const courierSchema = z.object({ type: z.literal("courier"), code: z.string().trim().min(1), name: z.string().trim().min(1), branchId: z.string().refine(Types.ObjectId.isValid), routes: z.array(z.string().trim().min(1)).min(1), vehicles: z.array(z.string().trim().min(1)).default([]), capacity: z.number().int().positive() });
const inputSchema = z.discriminatedUnion("type", [branchSchema, facilitySchema, courierSchema]);

export async function GET(request: NextRequest) {
  try {
    assertLocalMailControl(request.url);
    await connectDatabase();
    const [branches, facilities, couriers] = await Promise.all([
      Branch.find({ active: true }).select("code name city serviceCities").sort({ code: 1 }).lean(),
      PickupFacility.find({ active: true }).select("code name city branchId").sort({ code: 1 }).lean(),
      Courier.find({ active: true }).select("code name branchId routes vehicles capacity available").sort({ code: 1 }).lean(),
    ]);
    return NextResponse.json({ branches, facilities, couriers });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load routing records." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    assertLocalMailControl(request.url);
    assertSameOrigin(request);
    const input = inputSchema.parse(await request.json());
    await connectDatabase();
    if (input.type === "branch") {
      await Branch.create({ ...input, code: input.code.toUpperCase(), active: true });
    } else if (input.type === "facility") {
      if (!(await Branch.exists({ _id: input.branchId, active: true }))) return NextResponse.json({ error: "Select an active branch first." }, { status: 400 });
      await PickupFacility.create({ ...input, code: input.code.toUpperCase(), active: true });
      await schedulePendingEmailPickups();
    } else {
      if (!(await Branch.exists({ _id: input.branchId, active: true }))) return NextResponse.json({ error: "Select an active branch first." }, { status: 400 });
      await Courier.create({ ...input, code: input.code.toUpperCase(), available: true, active: true });
      await schedulePendingEmailPickups();
    }
    return NextResponse.json({ saved: true }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues.map((issue) => issue.message).join("; ") }, { status: 400 });
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return NextResponse.json({ error: "That code is already in use. Choose a different code." }, { status: 409 });
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save routing record." }, { status: 400 });
  }
}

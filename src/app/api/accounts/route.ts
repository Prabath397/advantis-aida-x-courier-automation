import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { Account } from "@/models";
import { isAuthenticatedRequest } from "@/lib/session";

export async function GET(request: Request) {
  try {
    if (!isAuthenticatedRequest(request)) return NextResponse.json({ error: "Sign in to use ProjectCourier." }, { status: 401 });
    await connectDatabase();
    const rows = await Account.find({ active: true }).sort({ code: 1 }).select("code name").lean();
    return NextResponse.json(rows.map((a) => ({ value: `${a.code} - ${a.name}` })));
  } catch (error) {
    if (process.env.NODE_ENV === "development") console.error("GET /api/accounts: MongoDB unavailable", error);
    return NextResponse.json({ error: "MongoDB is unavailable. Using the sample accounts in the pickup form." }, { status: 503 });
  }
}

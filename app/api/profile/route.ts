import { NextResponse } from "next/server";
import {
  getUserProfileRecord,
  saveUserProfileRecord,
} from "@/lib/database/repository";
import { userProfileUpdateSchema } from "@/lib/validation/schemas";

export async function GET() {
  try {
    const result = await getUserProfileRecord();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load profile" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const parsed = userProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid profile payload",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const result = await saveUserProfileRecord(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update profile" },
      { status: 500 }
    );
  }
}

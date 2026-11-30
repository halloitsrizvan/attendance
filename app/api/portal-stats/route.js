import dbConnect from "@/lib/mongodb";
import Student from "@/models/studentsModel";
import Teacher from "@/models/teachersModel";
import Classes from "@/models/classes";
import { NextResponse } from "next/server";

// Public, aggregate-only counts for the student portal landing page.
// No personal data is returned.
export const dynamic = "force-dynamic";

export async function GET() {
  await dbConnect();
  try {
    const [students, teachers, classes] = await Promise.all([
      Student.countDocuments({ active: { $ne: false } }),
      Teacher.countDocuments({ active: { $ne: false } }),
      Classes.countDocuments({}),
    ]);

    return NextResponse.json(
      { students, teachers, classes },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
    );
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

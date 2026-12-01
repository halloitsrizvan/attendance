import dbConnect from "@/lib/mongodb";
import Attendance from "@/models/attendanceModel";
import Classes from "@/models/classes";
import AcademicYear from "@/models/academicYearModel";
import { getActiveAcademicYearId } from "@/lib/getActiveAcademicYear";
import mongoose from "mongoose";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const TIMES = ["Morning", "Afternoon", "Night"];

// Number of attendance sessions taken per class for Morning / Afternoon / Night.
// A session = one distinct (class, attendanceTime, calendar day) combination.
export async function GET(req) {
  await dbConnect();
  try {
    const { searchParams } = new URL(req.url);
    let yearId = searchParams.get("academicYearId");
    if (!yearId || !mongoose.Types.ObjectId.isValid(yearId)) {
      yearId = await getActiveAcademicYearId();
    }
    if (!yearId) {
      return NextResponse.json({ error: "No active academic year found" }, { status: 404 });
    }
    const yearObjectId = new mongoose.Types.ObjectId(yearId.toString());

    const year = await AcademicYear.findById(yearObjectId).select("name createdAt").lean();
    if (!year) {
      return NextResponse.json({ error: "Academic year not found" }, { status: 404 });
    }

    // Session starts on the (IST) day the academic year was created.
    // Records tagged to this year but dated before that day are excluded.
    const startDay = new Date(year.createdAt).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const sessionStart = new Date(`${startDay}T00:00:00+05:30`);

    const [grouped, classDocs] = await Promise.all([
      Attendance.aggregate([
        {
          $match: {
            academicYearId: yearObjectId,
            attendanceTime: { $in: TIMES },
            attendanceDate: { $gte: sessionStart },
          },
        },
        {
          $group: {
            _id: {
              classNumber: "$classNumber",
              time: "$attendanceTime",
              day: { $dateToString: { format: "%Y-%m-%d", date: "$attendanceDate", timezone: "Asia/Kolkata" } },
            },
          },
        },
        { $group: { _id: { classNumber: "$_id.classNumber", time: "$_id.time" }, sessions: { $sum: 1 } } },
      ]),
      Classes.find({}).select("class").lean(),
    ]);

    const map = {};
    const ensure = (cls) => {
      if (!map[cls]) map[cls] = { classNumber: cls, Morning: 0, Afternoon: 0, Night: 0 };
      return map[cls];
    };
    classDocs.forEach((c) => {
      if (c.class !== undefined && c.class !== null) ensure(Number(c.class));
    });
    grouped.forEach((g) => {
      const cls = Number(g._id.classNumber);
      if (isNaN(cls)) return;
      ensure(cls)[g._id.time] = g.sessions;
    });

    const classes = Object.values(map)
      .map((c) => ({ ...c, total: c.Morning + c.Afternoon + c.Night }))
      .sort((a, b) => a.classNumber - b.classNumber);

    return NextResponse.json({
      academicYearId: yearObjectId,
      academicYearName: year.name || "",
      sessionStart: startDay,
      classes,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

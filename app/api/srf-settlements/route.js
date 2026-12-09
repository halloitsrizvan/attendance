import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import SrfSettlement from '@/models/srfSettlementModel';
import Settings from '@/models/settingsModel';
import { getActiveAcademicYearId } from '@/lib/getActiveAcademicYear';

const getSrfRate = async () => {
  const setting = await Settings.findOne({ key: 'srf_rate_per_minus' }).lean();
  const rate = Number(setting?.value);
  return Number.isFinite(rate) && rate > 0 ? rate : 100;
};

export async function GET(request) {
  await dbConnect();
  try {
    const activeYearId = await getActiveAcademicYearId();
    if (!activeYearId) {
      return NextResponse.json({ error: 'No active academic year found' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const studentIds = (searchParams.get('studentIds') || '')
      .split(',')
      .filter(id => mongoose.Types.ObjectId.isValid(id));

    const query = { academicYearId: activeYearId };
    if (studentIds.length > 0) query.studentId = { $in: studentIds };

    const [settlements, ratePerMinus] = await Promise.all([
      SrfSettlement.find(query).lean(),
      getSrfRate()
    ]);
    return NextResponse.json({ academicYearId: activeYearId, ratePerMinus, settlements });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  await dbConnect();
  try {
    const activeYearId = await getActiveAcademicYearId();
    if (!activeYearId) {
      return NextResponse.json({ error: 'No active academic year found' }, { status: 400 });
    }

    const body = await request.json();
    if (!mongoose.Types.ObjectId.isValid(body.studentId)) {
      return NextResponse.json({ error: 'Invalid student' }, { status: 400 });
    }

    const settledMinus = Number(body.settledMinus);
    if (!Number.isFinite(settledMinus) || settledMinus <= 0) {
      return NextResponse.json({ error: 'Payable minus must be greater than zero' }, { status: 400 });
    }

    const ratePerMinus = await getSrfRate();
    const amount = Math.round(settledMinus * ratePerMinus * 100) / 100;
    const settlement = await SrfSettlement.create({
      studentId: body.studentId,
      academicYearId: activeYearId,
      settledMinus,
      ratePerMinus,
      amount,
      recordedBy: mongoose.Types.ObjectId.isValid(body.recordedBy) ? body.recordedBy : null
    });

    return NextResponse.json(settlement, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json({ error: 'This student has already paid SRF for the active academic year' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

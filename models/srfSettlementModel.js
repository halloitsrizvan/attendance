import mongoose from 'mongoose';

const srfSettlementSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  academicYearId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AcademicYear',
    required: true
  },
  settledMinus: {
    type: Number,
    required: true,
    min: 0
  },
  ratePerMinus: {
    type: Number,
    required: true,
    default: 100
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  paidAt: {
    type: Date,
    default: Date.now
  },
  recordedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Teacher',
    default: null
  }
}, { timestamps: true });

srfSettlementSchema.index({ studentId: 1, academicYearId: 1 }, { unique: true });

export default mongoose.models.SrfSettlement || mongoose.model('SrfSettlement', srfSettlementSchema);

import mongoose from 'mongoose';

const academicYearSchema = new mongoose.Schema(
  {
    year: {
      type: String,
      required: [true, 'Academic year is required'],
      trim: true,
    },
    start: {
      type: String,
      required: [true, 'Start date is required'],
      trim: true,
    },
    end: {
      type: String,
      required: [true, 'End date is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['Active', 'Archived'],
      default: 'Archived',
    },
  },
  { timestamps: true }
);

const AcademicYear = mongoose.model('AcademicYear', academicYearSchema);

export default AcademicYear;

import mongoose from 'mongoose';

// Bank accounts of a teacher, one document per teacher, in the order the admin entered them.
// Kept out of the Employee model on purpose: many public, student and teacher endpoints read
// Employee. The only public reader is the registration form, for the subjects a student picks.
const teacherBankAccountSchema = new mongoose.Schema(
  {
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      unique: true
    },
    accounts: [{
      _id: false,
      bankName: { type: String, trim: true, required: true },
      branchName: { type: String, trim: true, default: '' },
      accountName: { type: String, trim: true, required: true },
      // Text, not a number: some accounts start with 0
      accountNumber: { type: String, trim: true, required: true }
    }]
  },
  { timestamps: true }
);

const TeacherBankAccount = mongoose.model('TeacherBankAccount', teacherBankAccountSchema);

export default TeacherBankAccount;

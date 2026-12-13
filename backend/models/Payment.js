import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student ID is required']
  },
  studentIdNumber: {
    type: String,
    required: [true, 'Student ID number is required'],
    trim: true
  },
  subjects: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject'
  }],
  subjectName: {
    type: String,
    trim: true,
    default: ''
  },
  billingMonth: {
    type: String,
    trim: true,
    default: '' // Format: YYYY-MM for monthly fee cycle
  },
  slipUrl: {
    type: String,
    trim: true,
    default: ''
  },
  slipOriginalName: {
    type: String,
    trim: true,
    default: ''
  },
  approvalStatus: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Approved'
  },
  rejectionReason: {
    type: String,
    trim: true,
    default: ''
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  },
  approvedAt: {
    type: Date,
    default: null
  },
  totalAmount: {
    type: Number,
    required: [true, 'Total amount is required'],
    min: 0
  },
  month: {
    type: String,
    required: [true, 'Payment month is required'],
    default: function() {
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      return months[new Date().getMonth()];
    }
  },
  paymentType: {
    type: String,
    enum: ['Admission Fee', 'Monthly Fee', 'Admission & Monthly Fee', 'Registration Fee', 'ID card fee'],
    default: 'Monthly Fee'
  },
  purpose: {
    type: String,
    default: ''
  },
  receiptNumber: {
    type: String,
    default: ''
  },
  admissionFee: {
    type: Number,
    default: 0,
    min: 0
  },
  monthlyFee: {
    type: Number,
    default: 0,
    min: 0
  },
  paymentStatus: {
    type: String,
    enum: ['Paid', 'Pending', 'Unpaid (COD)', 'Unpaid'],
    default: 'Paid'
  },
  paymentMethod: {
    type: String,
    required: [true, 'Payment method is required'],
    enum: ['Cash', 'Card', 'Bank Transfer', 'Bank transfer', 'Online', 'Cash on delivery'],
    default: 'Cash'
  },
  paymentDate: {
    type: Date,
    required: [true, 'Payment date is required']
  },
  cardType: {
    type: String,
    enum: ['Full Card', 'Half Card', 'Free Card'],
    default: 'Full Card'
  },
  notes: {
    type: String,
    default: ''
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: false
  }
}, { timestamps: true });

// Index for better query performance
paymentSchema.index({ studentId: 1, month: 1 });
paymentSchema.index({ paymentDate: -1 });

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;


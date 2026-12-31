import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const employeeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  role: {
    type: String,
    required: [true, 'Role is required'],
    trim: true
  },
  // Teacher login code shown to the super admin (EDV-TCH-001)
  teacherCode: {
    type: String,
    trim: true,
    unique: true,
    sparse: true
  },
  subjects: [{
    type: String,
    trim: true
  }],
  grades: [{
    type: String,
    trim: true
  }],
  teachingAssignments: [{
    grade: { type: String, trim: true, default: '' },
    streams: [{ type: String, trim: true }],
    subjects: [{ type: String, trim: true }],
  }],
  createdByAdmin: {
    type: Boolean,
    default: false
  },
  credentialsSmsSentAt: {
    type: Date,
    default: null
  },
  lastLoginAt: {
    type: Date,
    default: null
  },
  // When the teacher closed the Zora Solutions popup. Once set, it is never shown again
  zoraPopupClosedAt: {
    type: Date,
    default: null
  },
  profileImage: {
    type: String,
    default: ''
  },
  // Public Profile Fields for Landing Page
  nameSinhala: {
    type: String,
    trim: true,
    default: ''
  },
  nameWeb: {
    type: String,
    trim: true,
    default: ''
  },
  qualifications: {
    type: String,
    trim: true,
    default: ''
  },
  bio: {
    type: String,
    trim: true,
    default: ''
  },
  bioSinhala: {
    type: String,
    trim: true,
    default: ''
  },
  classDescription: {
    type: String,
    trim: true,
    default: ''
  },
  classDescriptionSinhala: {
    type: String,
    trim: true,
    default: ''
  },
  subjectIntroduction: {
    type: String,
    trim: true,
    default: ''
  },
  subjectIntroductionSinhala: {
    type: String,
    trim: true,
    default: ''
  },
  classLogo: {
    type: String,
    default: ''
  },
  facebookLink: {
    type: String,
    trim: true,
    default: ''
  },
  tiktokLink: {
    type: String,
    trim: true,
    default: ''
  },
  websiteLink: {
    type: String,
  trim: true,
    default: ''
  },
  instagramLink: {
    type: String,
    trim: true,
    default: ''
  },
  youtubeLink: {
    type: String,
    trim: true,
    default: ''
  },
  subjectStream: {
    type: String,
    trim: true,
    default: ''
  },
  isPublicProfile: {
    type: Boolean,
    default: true
  },
  phone: {
    type: String,
    trim: true,
    default: ''
  },
  basicSalary: {
    type: Number,
    default: 0,
    min: 0
  },
  bankName: {
    type: String,
    trim: true,
    default: ''
  },
  branchName: {
    type: String,
    trim: true,
    default: ''
  },
  accountNumber: {
    type: String,
    trim: true,
    default: ''
  },
  accountHolderName: {
    type: String,
    trim: true,
    default: ''
  },
  commission: {
    type: Number,
    default: 0,
    min: 0
  },
  commissionPercentage: {
    type: Number,
    default: 60,
    min: 0,
    max: 100
  },
  monthlyCommissions: [{
    month: {
      type: String,
      required: true,
      enum: ['January', 'February', 'March', 'April', 'May', 'June', 
             'July', 'August', 'September', 'October', 'November', 'December']
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    classCommission: {
      type: Number,
      default: 0
    },
    manualCommission: {
      type: Number,
      default: 0
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  salaryPayments: [{
    month: {
      type: String,
      required: true
    },
    year: {
      type: Number,
      default: () => new Date().getFullYear()
    },
    basicSalary: {
      type: Number,
      default: 0
    },
    commission: {
      type: Number,
      default: 0
    },
    classIncome: {
      type: Number,
      default: 0
    },
    teacherShare: {
      type: Number,
      default: 0
    },
    advance: {
      type: Number,
      default: 0
    },
    leaveDeduction: {
      type: Number,
      default: 0
    },
    excessLeaveDays: {
      type: Number,
      default: 0
    },
    overtimeHours: {
      type: Number,
      default: 0
    },
    overtimeRate: {
      type: Number,
      default: 0
    },
    overtimeAmount: {
      type: Number,
      default: 0
    },
    totalAmount: {
      type: Number,
      required: true
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'Bank Transfer', 'Card', 'Online', 'Cheque'],
      required: true
    },
    transactionReference: {
      type: String,
      default: ''
    },
    receiptNumber: {
      type: String,
      default: ''
    },
    cardId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InstituteCard',
      required: false
    },
    cardName: {
      type: String,
      default: ''
    },
    cardType: {
      type: String,
      default: ''
    },
    cardLast4: {
      type: String,
      default: ''
    },
    onlinePlatform: {
      type: String,
      default: ''
    },
    notes: {
      type: String,
      default: ''
    },
    payeeName: {
      type: String,
      default: ''
    },
    chequeNumber: {
      type: String,
      default: ''
    },
    chequeDate: {
      type: Date
    },
    issuingBankAndBranch: {
      type: String,
      default: ''
    },
    paymentDate: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['Paid', 'Unpaid'],
      default: 'Paid'
    },
    paidAt: {
      type: Date,
      default: Date.now
    }
  }],
  permissions: {
    Dashboard: { type: Boolean, default: false },
    Employee: { type: Boolean, default: false },
    Students: { type: Boolean, default: false },
    Subjects: { type: Boolean, default: false },
    Class: { type: Boolean, default: false },
    Expenses: { type: Boolean, default: false },
    Salary: { type: Boolean, default: false },
    Income: { type: Boolean, default: false }
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Hash password before saving
employeeSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Compare password method
employeeSchema.methods.comparePassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Remove password from JSON output
employeeSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

const Employee = mongoose.model('Employee', employeeSchema);

export default Employee;
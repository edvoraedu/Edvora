import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Settings from './Settings.js';

const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Student name is required'],
    trim: true
  },
  firstName: {
    type: String,
    trim: true
  },
  lastName: {
    type: String,
    trim: true
  },
  studentId: {
    type: String,
    required: [true, 'Student ID is required'],
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: false,
    unique: false, // Allow duplicate emails for family members (siblings)
    lowercase: true,
    trim: true
  },
  birthday: {
    type: Date,
    required: [true, 'Birthday is required']
  },
  gender: {
    type: String,
    required: false,
    enum: ['Male', 'Female', 'Other'],
    default: 'Other'
  },
  nic: {
    type: String,
    trim: true
  },
  whatsappNumber: {
    type: String,
    trim: true
  },
  school: {
    type: String,
    trim: true
  },
  grade: {
    type: String,
    trim: true
  },
  stream: {
    type: String,
    trim: true
  },
  medium: {
    type: String,
    trim: true
  },
  mobile: {
    type: String,
    required: false,
    trim: true
  },
  address: {
    type: String,
    trim: true
  },
  city: {
    type: String,
    trim: true
  },
  district: {
    type: String,
    trim: true
  },
  // Cloudinary address, or a small JPEG data URL when Cloudinary is not set up. Left out of queries unless asked for with +profileImage,
  // which keeps student lists light.
  profileImage: {
    type: String,
    default: '',
    select: false
  },
  // 2. Parent / Guardian Details
  guardianName: {
    type: String,
    trim: true
  },
  guardianRelationship: {
    type: String,
    trim: true
  },
  guardianTelephone: {
    type: String,
    trim: true
  },
  guardianEmail: {
    type: String,
    trim: true,
    lowercase: true
  },
  guardianAddress: {
    type: String,
    trim: true
  },
  guardianFirstName: {
    type: String,
    trim: true
  },
  guardianLastName: {
    type: String,
    trim: true
  },
  // 3. Class Details
  subject: {
    type: String,
    trim: true
  },
  teacherName: {
    type: String,
    trim: true
  },
  classType: {
    type: String,
    enum: ['Physical', 'Online'],
    default: 'Online'
  },
  classDay: {
    type: String,
    trim: true
  },
  classTime: {
    type: String,
    trim: true
  },
  classLocation: {
    type: String,
    trim: true
  },
  // 4. Login Details (for LMS)
  username: {
    type: String,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: false,
    select: false,
    default: null
  },
  // 5. Registration Details
  registrationDate: {
    type: Date,
    default: Date.now
  },
  registrationStatus: {
    type: String,
    enum: ['Active', 'Inactive', 'Pending'],
    default: 'Pending'
  },
  // Signed up or approved while registration was free, so never asked for the fee later
  registrationFeeWaived: {
    type: Boolean,
    default: false
  },
  studentMode: {
    type: String,
    enum: ['online', 'physical'],
    default: 'online'
  },
  cardType: {
    type: String,
    enum: ['Full Card', 'Half Card', 'Free Card'],
    default: 'Full Card'
  },
  feeConcession: {
    cardType: {
      type: String,
      enum: ['Full Card', 'Half Card', 'Free Card'],
      default: 'Full Card'
    },
    scope: {
      type: String,
      enum: ['all', 'specific'],
      default: 'all'
    },
    subjects: [{
      type: String,
      trim: true
    }]
  },
  paymentStatus: {
    type: String,
    enum: ['Paid', 'Pending'],
    default: 'Pending'
  },
  admissionFee: {
    type: Number,
    default: 0,
    min: 0
  },
  monthlyClassFee: {
    type: Number,
    default: 0,
    min: 0
  },
  totalFee: {
    type: Number,
    default: 0,
    min: 0
  },
  enrolledSubjects: [{
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject'
    },
    subjectName: {
      type: String,
      trim: true
    },
    teacherName: {
      type: String,
      trim: true
    },
    classType: {
      type: String,
      enum: ['Physical', 'Online'],
      default: 'Online'
    },
    classDay: {
      type: String,
      trim: true
    },
    classTime: {
      type: String,
      trim: true
    },
    classLocation: {
      type: String,
      trim: true
    },
    admissionFee: {
      type: Number,
      default: 0
    },
    monthlyClassFee: {
      type: Number,
      default: 0
    },
    totalFee: {
      type: Number,
      default: 0
    },
    registrationDate: {
      type: Date,
      default: Date.now
    },
    registrationStatus: {
      type: String,
      enum: ['Active', 'Inactive', 'Pending'],
      default: 'Pending'
    },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Pending'],
      default: 'Pending'
    },
    cardType: {
      type: String,
      enum: ['Full Card', 'Half Card', 'Free Card'],
      default: 'Full Card'
    },
    enrolledAt: {
      type: Date,
      default: Date.now
    }
  }],
  // Legacy & Compatibility Fields
  subjects: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject'
  }],
  subjectPrices: [{
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    }
  }],
  hasSpecialNeeds: {
    type: Boolean,
    default: false
  },
  specialNeed: {
    type: String,
    trim: true
  },
  specialNeedsDetails: {
    type: String,
    trim: true
  },
  paymentType: {
    type: String,
    required: false,
    enum: ['cash', 'card']
  },
  totalPrice: {
    type: Number,
    default: 0,
    min: 0
  },
  isRegistered: {
    type: Boolean,
    default: false
  },
  // 6. Student ID Card Details
  idCardNumber: {
    type: String,
    trim: true
  },
  idCardOption: {
    type: String,
    enum: ['has_card', 'no_card'],
    default: 'has_card'
  },
  idCardStatus: {
    type: String,
    enum: ['Existing', 'Ready for pickup', 'Pending delivery', 'Delivered', 'None', 'Requested'],
    default: 'None'
  },
  idCardRequested: {
    type: Boolean,
    default: false
  },
  idCardRequestDate: {
    type: Date
  },
  idCardRequestNotes: {
    type: String,
    default: ''
  },
  idCardFulfillment: {
    type: String,
    enum: ['pickup', 'cod', 'none'],
    default: 'none'
  },
  idCardFee: {
    type: Number,
    default: 500
  },
  idCardDeliveryFee: {
    type: Number,
    default: 150
  },
  idCardTotalPaid: {
    type: Number,
    default: 0
  },
  idCardPaymentStatus: {
    type: String,
    enum: ['Paid', 'Unpaid (COD)', 'Pending', 'Unpaid', 'Not applicable'],
    default: 'Not applicable'
  },
  idCardPaymentMethod: {
    type: String,
    trim: true
  },
  idCardReceiptNumber: {
    type: String,
    trim: true
  },
  idCardDeliveryDetails: {
    contactNumber: { type: String, trim: true },
    city: { type: String, trim: true },
    deliveryAddress: { type: String, trim: true },
    referenceNumber: { type: String, trim: true },
    deliveryStatus: {
      type: String,
      enum: ['Pending', 'Delivered'],
      default: 'Pending'
    },
    deliveredAt: { type: Date }
  },
  // Optional promo / referral code entered at registration (stored uppercase)
  promoCode: {
    type: String,
    trim: true,
    uppercase: true,
    default: ''
  },
  approvedAt: {
    type: Date,
    default: null
  },
  rejectedAt: {
    type: Date,
    default: null
  },
  rejectionReason: {
    type: String,
    trim: true,
    default: ''
  },
  // When the "login details / registration confirmed" SMS was last sent
  credentialsSmsSentAt: {
    type: Date,
    default: null
  },
  // Single-Device Session Lock: only 1 active device allowed per student account
  activeSessionId: {
    type: String,
    trim: true,
    default: ''
  },
  activeDeviceName: {
    type: String,
    trim: true,
    default: ''
  },
  activeSessionIp: {
    type: String,
    trim: true,
    default: ''
  },
  lastLoginAt: {
    type: Date,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

studentSchema.index({ promoCode: 1 });
studentSchema.index({ registrationStatus: 1, createdAt: -1 });

// Hash password before saving if modified
studentSchema.pre('save', async function() {
  if (this.registrationFeeWaived || this.registrationStatus === 'Inactive') return;
  if (!this.isNew && !this.isModified('registrationStatus')) return;
  if (!(await Settings.isRegistrationFeeOn())) this.registrationFeeWaived = true;
});

studentSchema.pre('save', async function(next) {
  if (!this.isModified('password') || !this.password) return next();
  // Prevent double hashing if the password is already a bcrypt hash
  if (this.password.startsWith('$2a$') || this.password.startsWith('$2b$')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Compare password method
studentSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

// Remove password and session secret from JSON output
studentSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.activeSessionId;
  return obj;
};

const Student = mongoose.model('Student', studentSchema);

export default Student;


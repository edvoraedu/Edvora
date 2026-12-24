import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import GradeSubject from '../models/GradeSubject.js';
import '../models/Grade.js';
import Payment from '../models/Payment.js';
import Expense from '../models/Expense.js';
import Admin from '../models/Admin.js';
import Employee from '../models/Employee.js';
import Course from '../models/Course.js';
import CourseEnrollment from '../models/CourseEnrollment.js';
import VideoSession from '../models/VideoSession.js';
import { syncTeacherCommissions } from '../services/commissionService.js';
import { recordStudentIdCardIncome } from '../services/idCardIncomeSync.js';
import { getTeacherScope, getTeacherSubjectIds, getTeacherSubjectNames } from '../utils/teacherPermission.js';
import { canonicalStream, isClassOpenTo, resolveRegistrationSubjects } from '../utils/registrationSubjects.js';
import { studentVerifyUrl } from '../utils/studentIdVerification.js';
import { deleteImage, isCloudinaryConfigured, saveImage } from '../services/imageStorageService.js';

const generateStudentToken = (id, sessionId = '') => jwt.sign(
  { id, userType: 'student', ...(sessionId ? { sid: sessionId } : {}) },
  process.env.JWT_SECRET || 'your-secret-key',
  { expiresIn: '7d' }
);

const parseStudentDeviceName = (ua = '') => {
  const s = String(ua || '');
  let browser = 'Browser';
  if (/Edg\//i.test(s)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(s)) browser = 'Opera';
  else if (/Chrome\//i.test(s) && !/Chromium/i.test(s)) browser = 'Chrome';
  else if (/Firefox\//i.test(s)) browser = 'Firefox';
  else if (/Safari\//i.test(s)) browser = 'Safari';

  let os = 'Device';
  if (/iPhone/i.test(s)) os = 'iPhone';
  else if (/iPad/i.test(s)) os = 'iPad';
  else if (/Android/i.test(s)) os = 'Android';
  else if (/Windows/i.test(s)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(s)) os = 'Mac';
  else if (/Linux/i.test(s)) os = 'Linux';

  return `${browser} on ${os}`;
};

const getStudentClientIp = (req) => {
  const fwd = req.headers?.['x-forwarded-for'];
  const raw = Array.isArray(fwd) ? fwd[0] : (fwd || req.ip || req.socket?.remoteAddress || '');
  return String(raw).split(',')[0].trim().slice(0, 80);
};


export const generateEdvoraStudentId = async () => {
  const existingStudents = await Student.find({
    studentId: { $regex: /^EDV-STU-\d{5}$/ }
  }).sort({ studentId: -1 }).limit(1);

  let nextNumber = 1;
  if (existingStudents.length > 0 && existingStudents[0].studentId) {
    const match = existingStudents[0].studentId.match(/EDV-STU-(\d{5})/);
    if (match) {
      nextNumber = parseInt(match[1], 10) + 1;
    }
  } else {
    const totalCount = await Student.countDocuments();
    nextNumber = totalCount + 1;
  }

  return `EDV-STU-${String(nextNumber).padStart(5, '0')}`;
};

const getStudentProfileData = (student) => ({
  id: student._id,
  _id: student._id,
  name: student.name,
  email: student.email || '',
  phone: student.mobile || '',
  whatsappNumber: student.whatsappNumber || '',
  birthday: student.birthday || null,
  gender: student.gender || '',
  address: student.address || '',
  city: student.city || '',
  district: student.district || '',
  school: student.school || '',
  stream: student.stream || '',
  medium: student.medium || '',
  status: student.status || 'Active',
  registrationStatus: student.registrationStatus || '',
  approvedAt: student.approvedAt || null,
  verifyUrl: student.registrationStatus === 'Active' ? studentVerifyUrl(student._id) : '',
  createdAt: student.createdAt || null,
  guardianName: student.guardianName || '',
  guardianRelationship: student.guardianRelationship || '',
  guardianTelephone: student.guardianTelephone || '',
  guardianEmail: student.guardianEmail || '',
  guardianAddress: student.guardianAddress || '',
  studentId: student.studentId,
  username: student.username || '',
  profileImage: student.profileImage || '',
  grade: student.grade || '',
  classType: student.classType || '',
  studentMode: student.studentMode || 'online',
  subject: student.subject || '',
  subjects: student.subjects || [],
  enrolledSubjects: student.enrolledSubjects || [],
  cardType: student.cardType || 'Full Card',
  totalPrice: student.totalPrice || student.totalFee || 0,
  idCardOption: student.idCardOption || 'no_card',
  idCardNumber: student.idCardNumber || '',
  idCardStatus: student.idCardStatus || 'None',
  idCardRequested: Boolean(student.idCardRequested || student.idCardStatus === 'Requested'),
  idCardRequestDate: student.idCardRequestDate || null,
  idCardFulfillment: student.idCardFulfillment || 'none',
  idCardFee: student.idCardFee || 500,
  idCardDeliveryFee: student.idCardDeliveryFee || 150,
  idCardTotalPaid: student.idCardTotalPaid || 0,
  idCardPaymentStatus: student.idCardPaymentStatus || 'Not applicable',
  idCardReceiptNumber: student.idCardReceiptNumber || '',
  idCardDeliveryDetails: student.idCardDeliveryDetails || {},
  role: 'student',
  type: 'student'
});

export const getStudentProfile = async (req, res) => {
  try {
    const student = await Student.findById(req.student._id)
      .select('+profileImage')
      .populate('subjects', 'name category price description duration image')
      .populate('subjectPrices.subjectId', 'name price');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        user: getStudentProfileData(student)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const updateStudentProfile = async (req, res) => {
  try {
    const student = await Student.findById(req.student._id).select('+password +profileImage');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    const { name, email, phone, birthday, gender, address, currentPassword, newPassword } = req.body;
    const cleanName = name?.trim();
    const cleanEmail = email?.trim().toLowerCase();
    const cleanPhone = phone?.trim() || '';

    if (!cleanName) {
      return res.status(400).json({
        success: false,
        message: 'Name is required'
      });
    }

    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'A valid email address is required'
      });
    }

    student.name = cleanName;
    student.email = cleanEmail;
    student.mobile = cleanPhone;
    if (birthday) {
      const parsedDob = new Date(birthday);
      if (!Number.isNaN(parsedDob.getTime())) student.birthday = parsedDob;
    }
    if (['Male', 'Female', 'Other'].includes(gender)) {
      student.gender = gender;
    }
    if (address !== undefined) {
      student.address = String(address || '').trim();
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password is required to set a new password'
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 6 characters'
        });
      }

      const isMatch = await student.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: 'Current password is incorrect'
        });
      }

      student.password = newPassword.trim();
      student.isRegistered = true;
    }

    await student.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: getStudentProfileData(student)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @route   POST /api/students/me/profile-image
// @body    { image }  a JPEG data URL, already cropped and shrunk by the browser
// The column holds 64 KB, so anything bigger is refused.
const MAX_PROFILE_IMAGE_CHARS = 60000;

export const uploadStudentProfileImage = async (req, res) => {
  try {
    const image = typeof req.body?.image === 'string' ? req.body.image : '';
    const base64 = image.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/)?.[1] || '';
    const bytes = Buffer.from(base64, 'base64');
    const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!isJpeg || image.length > MAX_PROFILE_IMAGE_CHARS) {
      return res.status(400).json({
        success: false,
        message: 'This photo could not be used. Please choose another one.'
      });
    }

    const student = await Student.findById(req.student._id).select('+profileImage');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // The small JPEG itself goes in the database only when Cloudinary is not set up
    const oldImage = student.profileImage;
    student.profileImage = isCloudinaryConfigured()
      ? await saveImage({ buffer: bytes, mimetype: 'image/jpeg' })
      : image;
    await student.save();
    await deleteImage(oldImage);

    res.status(200).json({
      success: true,
      message: 'Profile picture updated successfully',
      data: {
        user: getStudentProfileData(student)
      }
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get all students
// @route   GET /api/students
// @access  Private
export const getStudents = async (req, res) => {
  try {
    const teacherScope = await getTeacherScope(req);
    let query = {};

    // Strict Teacher Scoping: A teacher CANNOT view or access students of other teachers.
    // They can ONLY see students enrolled in their own subjects!
    if (teacherScope.isTeacher) {
      const teacherSubIds = await getTeacherSubjectIds(teacherScope.teacherId);
      const teacherSubNames = await getTeacherSubjectNames(teacherScope.teacherId);
      const nameRegexes = teacherSubNames.map(n => new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'));

      query = {
        $or: [
          { subjects: { $in: teacherSubIds } },
          { 'enrolledSubjects.subjectId': { $in: teacherSubIds } },
          ...(nameRegexes.length > 0
            ? [
                { 'enrolledSubjects.subjectName': { $in: nameRegexes } },
                { subject: { $in: nameRegexes } }
              ]
            : [])
        ]
      };
    }

    const students = await Student.find(query)
      .populate('subjects', 'name price')
      .populate('subjectPrices.subjectId', 'name price')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: students.length,
      data: students
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single student
// @route   GET /api/students/:id
// @access  Private
export const getStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('subjects', 'name price')
      .populate('subjectPrices.subjectId', 'name price');
    
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const teacherSubIds = await getTeacherSubjectIds(teacherScope.teacherId);
      const teacherSubNames = await getTeacherSubjectNames(teacherScope.teacherId);
      const enrolledSubIds = (student.subjects || []).map(s => (s._id || s).toString());
      const enrolledSubNames = (student.enrolledSubjects || []).map(es => (es.subjectName || '').toLowerCase().trim());
      if (student.subject) enrolledSubNames.push(student.subject.toLowerCase().trim());

      const isEnrolledInTeacherSubject = teacherSubIds.some(id => enrolledSubIds.includes(id.toString())) ||
        teacherSubNames.some(name => enrolledSubNames.some(esn => esn.includes(name.toLowerCase())));

      if (!isEnrolledInTeacherSubject) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You can only view profiles of students enrolled in your classes.'
        });
      }
    }
    
    res.status(200).json({
      success: true,
      data: student
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create student
// @route   POST /api/students
// @access  Private
export const createStudent = async (req, res) => {
  try {
    const {
      name,
      studentId,
      email,
      birthday,
      gender,
      mobile,
      grade,
      guardianName,
      guardianRelationship,
      guardianTelephone,
      guardianEmail,
      guardianAddress,
      guardianFirstName,
      guardianLastName,
      subject,
      teacherName,
      classType,
      classDay,
      classTime,
      classLocation,
      username,
      password,
      registrationDate,
      registrationStatus,
      cardType,
      paymentStatus,
      admissionFee,
      monthlyClassFee,
      totalFee,
      subjects,
      subjectPrices,
      totalPrice,
      hasSpecialNeeds,
      specialNeed,
      specialNeedsDetails,
      paymentType,
      idCardOption,
      idCardNumber,
      idCardStatus,
      idCardFulfillment,
      idCardFee,
      idCardDeliveryFee,
      idCardTotalPaid,
      idCardPaymentStatus,
      idCardPaymentMethod,
      idCardReceiptNumber,
      idCardDeliveryDetails
    } = req.body;

    // Validate required fields (Full name, birthday, gender)
    if (!name || !birthday || !gender) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields (Student Full Name, Birthday, Gender)'
      });
    }

    // Auto-generate student ID if not provided or if "Auto-generated" placeholder is passed
    let finalStudentId = studentId;
    if (!finalStudentId || finalStudentId.trim() === '' || finalStudentId === 'Auto-generated') {
      finalStudentId = await generateEdvoraStudentId();
    }

    // Check if student ID already exists
    const studentExists = await Student.findOne({
      studentId: finalStudentId
    });

    if (studentExists) {
      return res.status(400).json({
        success: false,
        message: 'Student already exists with this Student ID'
      });
    }

    // Validate registration date if provided
    let finalRegistrationDate = new Date();
    if (registrationDate) {
      if (typeof registrationDate === 'string' && registrationDate.trim()) {
        const dateValue = new Date(registrationDate);
        if (!isNaN(dateValue.getTime())) {
          finalRegistrationDate = dateValue;
        }
      } else if (registrationDate instanceof Date) {
        finalRegistrationDate = registrationDate;
      }
    }

    // Parse guardian names
    let finalGuardianFirstName = guardianFirstName;
    let finalGuardianLastName = guardianLastName;
    if (guardianName && !guardianFirstName) {
      const parts = guardianName.trim().split(/\s+/);
      finalGuardianFirstName = parts.shift() || '';
      finalGuardianLastName = parts.join(' ') || '';
    }

    const finalMobile = (guardianTelephone || mobile || '').trim();
    const finalEmail = (email || username || guardianEmail || `${finalStudentId.toLowerCase()}@lms.local`).trim().toLowerCase();

    // Map subject to subjects array for backwards compatibility
    let finalSubjects = Array.isArray(subjects) ? [...subjects] : [];
    if (subject) {
      const foundSub = await Subject.findOne({
        $or: [
          ...(mongoose.Types.ObjectId.isValid(subject) ? [{ _id: subject }] : []),
          { name: { $regex: `^${subject.trim()}$`, $options: 'i' } }
        ]
      });
      if (foundSub && !finalSubjects.some(s => s.toString() === foundSub._id.toString())) {
        finalSubjects.push(foundSub._id);
      }
    }

    // Process subjectPrices: calculate totalPrice if provided
    let finalSubjectPrices = [];
    let finalTotalPrice = 0;

    if (subjectPrices && Array.isArray(subjectPrices) && subjectPrices.length > 0) {
      finalSubjectPrices = subjectPrices.map(sp => ({
        subjectId: sp.subjectId,
        price: parseFloat(sp.price) || 0
      }));
      finalTotalPrice = finalSubjectPrices.reduce((sum, sp) => sum + sp.price, 0);
    } else if (totalPrice !== undefined) {
      finalTotalPrice = Number(totalPrice) || 0;
    }

    const finalCardType = ['Full Card', 'Half Card', 'Free Card'].includes(cardType) ? cardType : 'Full Card';
    const admFee = 0; // Admission fee is now disabled
    let monFee = parseFloat(monthlyClassFee) || 0;
    if (finalCardType === 'Free Card') {
      monFee = 0;
    }
    const totFee = totalFee !== undefined ? (parseFloat(totalFee) || 0) : (admFee + monFee);

    let student;
    try {
      student = await Student.create({
        name: name.trim(),
        studentId: finalStudentId,
        email: finalEmail,
        birthday,
        gender,
        grade: grade ? grade.trim() : undefined,
        mobile: finalMobile,
        // 2. Parent / Guardian Details
        guardianName: guardianName ? guardianName.trim() : (finalGuardianFirstName ? `${finalGuardianFirstName} ${finalGuardianLastName}`.trim() : undefined),
        guardianRelationship: guardianRelationship ? guardianRelationship.trim() : undefined,
        guardianTelephone: guardianTelephone ? guardianTelephone.trim() : finalMobile,
        guardianEmail: guardianEmail ? guardianEmail.trim().toLowerCase() : undefined,
        guardianAddress: guardianAddress ? guardianAddress.trim() : undefined,
        guardianFirstName: finalGuardianFirstName,
        guardianLastName: finalGuardianLastName,
        // 3. Class Details
        subject: subject ? subject.trim() : undefined,
        teacherName: teacherName ? teacherName.trim() : undefined,
        classType: classType || 'Online',
        classDay: classDay ? classDay.trim() : undefined,
        classTime: classTime ? classTime.trim() : undefined,
        classLocation: classLocation ? classLocation.trim() : undefined,
        // 4. Login Details (for LMS)
        username: username ? username.trim().toLowerCase() : undefined,
        password: password && password.trim() ? password.trim() : undefined,
        isRegistered: Boolean(password && password.trim()),
        // 5. Registration Details
        registrationDate: finalRegistrationDate,
        registrationStatus: registrationStatus || 'Active',
        cardType: finalCardType,
        paymentStatus: paymentStatus || 'Pending',
        admissionFee: admFee,
        monthlyClassFee: monFee,
        totalFee: totFee,
        // Compatibility fields
        subjects: finalSubjects,
        subjectPrices: finalSubjectPrices,
        hasSpecialNeeds: hasSpecialNeeds || false,
        specialNeed: hasSpecialNeeds ? specialNeed : undefined,
        specialNeedsDetails: hasSpecialNeeds ? specialNeedsDetails : undefined,
        paymentType: paymentType || undefined,
        totalPrice: totFee || finalTotalPrice,
        // 6. Student ID Card Details
        idCardOption: idCardOption || 'has_card',
        idCardNumber: idCardNumber ? idCardNumber.trim() : undefined,
        idCardStatus: idCardStatus || (idCardOption === 'no_card' ? (idCardFulfillment === 'cod' ? 'Pending delivery' : 'Ready for pickup') : 'Existing'),
        idCardFulfillment: idCardFulfillment || 'none',
        idCardFee: idCardFee !== undefined ? Number(idCardFee) : 500,
        idCardDeliveryFee: idCardDeliveryFee !== undefined ? Number(idCardDeliveryFee) : 150,
        idCardTotalPaid: idCardTotalPaid !== undefined ? Number(idCardTotalPaid) : 0,
        idCardPaymentStatus: idCardPaymentStatus || (idCardOption === 'no_card' ? (idCardFulfillment === 'cod' ? 'Unpaid (COD)' : 'Paid') : 'Not applicable'),
        idCardPaymentMethod: idCardPaymentMethod ? idCardPaymentMethod.trim() : undefined,
        idCardReceiptNumber: idCardReceiptNumber ? idCardReceiptNumber.trim() : undefined,
        idCardDeliveryDetails: idCardDeliveryDetails || undefined,
        enrolledSubjects: (subject || finalSubjects.length > 0) ? [{
          subjectId: finalSubjects[0] || null,
          subjectName: subject ? subject.trim() : '',
          teacherName: teacherName ? teacherName.trim() : '',
          classType: classType || 'Online',
          classDay: classDay ? classDay.trim() : 'Saturday',
          classTime: classTime ? classTime.trim() : '',
          classLocation: classLocation ? classLocation.trim() : '',
          admissionFee: admFee,
          monthlyClassFee: monFee,
          totalFee: totFee,
          cardType: finalCardType,
          registrationDate: finalRegistrationDate,
          registrationStatus: registrationStatus || 'Active',
          paymentStatus: paymentStatus || 'Pending',
          enrolledAt: finalRegistrationDate
        }] : []
      });
    } catch (createError) {
      if (createError.code === 11000 && createError.keyPattern && createError.keyPattern.email) {
        return res.status(400).json({
          success: false,
          message: 'The database still has a unique constraint on email. Please run scripts/removeEmailUniqueIndex.js'
        });
      }
      throw createError;
    }

    // Auto-create Payment record for registration admission & monthly fees
    if (totFee > 0 || admFee > 0 || monFee > 0) {
      let pType = 'Monthly Fee';
      if (admFee > 0 && monFee > 0) pType = 'Admission & Monthly Fee';
      else if (admFee > 0) pType = 'Admission Fee';

      const regDate = finalRegistrationDate || new Date();
      const monthStr = regDate.toLocaleString('en-US', { month: 'long' });

      try {
        await Payment.create({
          studentId: student._id,
          studentIdNumber: finalStudentId,
          subjects: finalSubjects,
          totalAmount: totFee,
          admissionFee: admFee,
          monthlyFee: monFee,
          paymentType: pType,
          paymentStatus: paymentStatus || 'Paid',
          month: monthStr,
          paymentMethod: 'Cash',
          paymentDate: regDate,
          createdBy: req.user?._id || null,
          notes: `Registration Fee (${pType}) recorded on student admission`
        });
      } catch (payErr) {
        console.error('Error auto-creating registration payment record:', payErr);
      }

      // Sync 60% teacher commission from student monthly fee payment
      try {
        await syncTeacherCommissions();
      } catch (syncErr) {
        console.error('Error syncing teacher commissions after student registration:', syncErr);
      }
    }

    // Auto-create Payment record for ID card fee if paid (e.g. pickup paid or upfront paid)
    if (idCardOption === 'no_card' && idCardPaymentStatus === 'Paid') {
      try {
        const idPayAmount = Number(student.idCardTotalPaid) || ((Number(student.idCardFee) || 500) + (Number(student.idCardDeliveryFee) || 150));
        const currentMonth = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][new Date().getMonth()];
        await Payment.create({
          studentId: student._id,
          studentIdNumber: finalStudentId,
          subjects: finalSubjects,
          totalAmount: idPayAmount,
          month: currentMonth,
          admissionFee: 0,
          monthlyFee: 0,
          paymentType: 'ID card fee',
          purpose: 'ID card fee',
          paymentStatus: 'Paid',
          paymentMethod: idCardPaymentMethod || 'Cash',
          receiptNumber: idCardReceiptNumber || `REC-${Date.now().toString().slice(-6)}`,
          paymentDate: finalRegistrationDate || new Date(),
          createdBy: req.user?._id || null,
          notes: `ID card fee for student ${student.name} (${student.idCardNumber || finalStudentId})`
        });

        // Record as institutional income (ExtraIncome)
        await recordStudentIdCardIncome({
          student,
          amount: idPayAmount,
          paymentMethod: idCardPaymentMethod || 'Cash',
          receiptNumber: idCardReceiptNumber,
          date: finalRegistrationDate || new Date()
        });
      } catch (idPayErr) {
        console.error('Error creating ID card payment record:', idPayErr);
      }
    }

    // Populate subjects before sending response
    await student.populate('subjects', 'name price');

    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      data: student
    });
  } catch (error) {
    console.error('Error creating student:', error);
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0];
      let message = 'Duplicate entry';
      if (field === 'studentId') {
        message = 'This Student ID already exists. Please use a different Student ID.';
      } else {
        message = `${field} already exists`;
      }
      return res.status(400).json({
        success: false,
        message: message
      });
    }
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create student'
    });
  }
};

// @desc    Update student
// @route   PUT /api/students/:id
// @access  Private
export const updateStudent = async (req, res) => {
  try {
    const {
      name,
      studentId,
      email,
      birthday,
      gender,
      mobile,
      grade,
      guardianName,
      guardianRelationship,
      guardianTelephone,
      guardianEmail,
      guardianAddress,
      guardianFirstName,
      guardianLastName,
      subject,
      teacherName,
      classType,
      classDay,
      classTime,
      classLocation,
      username,
      password,
      registrationDate,
      registrationStatus,
      cardType,
      paymentStatus,
      admissionFee,
      monthlyClassFee,
      totalFee,
      subjects,
      subjectPrices,
      totalPrice,
      hasSpecialNeeds,
      specialNeed,
      specialNeedsDetails,
      paymentType,
      idCardOption,
      idCardNumber,
      idCardStatus,
      idCardFulfillment,
      idCardFee,
      idCardDeliveryFee,
      idCardTotalPaid,
      idCardPaymentStatus,
      idCardPaymentMethod,
      idCardReceiptNumber,
      idCardDeliveryDetails
    } = req.body;

    let student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    if (studentId && studentId !== student.studentId) {
      const studentIdExists = await Student.findOne({ studentId, _id: { $ne: student._id } });
      if (studentIdExists) {
        return res.status(400).json({
          success: false,
          message: 'Student ID already exists'
        });
      }
    }

    // Update 1. Student Details
    if (name) student.name = name.trim();
    if (studentId) student.studentId = studentId.trim();
    if (birthday) student.birthday = birthday;
    if (gender) student.gender = gender;
    if (grade !== undefined) student.grade = grade;

    // Update 2. Parent / Guardian Details
    if (guardianName !== undefined) {
      student.guardianName = guardianName;
      const parts = (guardianName || '').trim().split(/\s+/);
      student.guardianFirstName = parts.shift() || '';
      student.guardianLastName = parts.join(' ') || '';
    } else {
      if (guardianFirstName !== undefined) student.guardianFirstName = guardianFirstName;
      if (guardianLastName !== undefined) student.guardianLastName = guardianLastName;
    }
    if (guardianRelationship !== undefined) student.guardianRelationship = guardianRelationship;
    if (guardianTelephone !== undefined) {
      student.guardianTelephone = guardianTelephone;
      student.mobile = guardianTelephone;
    } else if (mobile) {
      student.mobile = mobile;
    }
    if (guardianEmail !== undefined) student.guardianEmail = guardianEmail;
    if (guardianAddress !== undefined) student.guardianAddress = guardianAddress;

    // Update 3. Class Details
    if (subject !== undefined) student.subject = subject;
    if (teacherName !== undefined) student.teacherName = teacherName;
    if (classType !== undefined) student.classType = classType;
    if (classDay !== undefined) student.classDay = classDay;
    if (classTime !== undefined) student.classTime = classTime;
    if (classLocation !== undefined) student.classLocation = classLocation;

    // Update 4. Login Details
    if (username !== undefined) student.username = username;
    if (email !== undefined) student.email = email;
    if (password && password.trim() !== '') {
      student.password = password.trim();
      student.isRegistered = true;
    }

    // Update 5. Registration Details
    if (registrationStatus !== undefined) student.registrationStatus = registrationStatus;
    if (cardType !== undefined && ['Full Card', 'Half Card', 'Free Card'].includes(cardType)) {
      student.cardType = cardType;
      if (student.enrolledSubjects && student.enrolledSubjects.length > 0) {
        student.enrolledSubjects[0].cardType = cardType;
      }
    }
    if (paymentStatus !== undefined) student.paymentStatus = paymentStatus;
    if (admissionFee !== undefined) student.admissionFee = parseFloat(admissionFee) || 0;
    if (monthlyClassFee !== undefined) {
      student.monthlyClassFee = student.cardType === 'Free Card' ? 0 : (parseFloat(monthlyClassFee) || 0);
    } else if (student.cardType === 'Free Card') {
      student.monthlyClassFee = 0;
    }
    if (totalFee !== undefined) {
      student.totalFee = parseFloat(totalFee) || 0;
      student.totalPrice = student.totalFee;
    } else if (admissionFee !== undefined || monthlyClassFee !== undefined || cardType !== undefined) {
      student.totalFee = (student.admissionFee || 0) + (student.monthlyClassFee || 0);
      student.totalPrice = student.totalFee;
    }
    if (registrationDate !== undefined && registrationDate !== null && registrationDate !== '') {
      const dateValue = new Date(registrationDate);
      if (!isNaN(dateValue.getTime())) {
        student.registrationDate = dateValue;
      }
    }

    // Handle subjects compatibility
    if (subjects !== undefined) {
      student.subjects = subjects;
    } else if (subject) {
      const foundSub = await Subject.findOne({
        $or: [
          ...(mongoose.Types.ObjectId.isValid(subject) ? [{ _id: subject }] : []),
          { name: { $regex: `^${subject.trim()}$`, $options: 'i' } }
        ]
      });
      if (foundSub && !student.subjects.some(s => s.toString() === foundSub._id.toString())) {
        student.subjects.push(foundSub._id);
      }
    }

    if (subjectPrices !== undefined && Array.isArray(subjectPrices) && subjectPrices.length > 0) {
      student.subjectPrices = subjectPrices.map(sp => ({
        subjectId: sp.subjectId,
        price: parseFloat(sp.price) || 0
      }));
      student.totalPrice = student.subjectPrices.reduce((sum, sp) => sum + sp.price, 0);
    } else if (totalPrice !== undefined) {
      student.totalPrice = Number(totalPrice);
    }

    if (hasSpecialNeeds !== undefined) student.hasSpecialNeeds = hasSpecialNeeds;
    if (specialNeed !== undefined) student.specialNeed = specialNeed;
    if (specialNeedsDetails !== undefined) student.specialNeedsDetails = specialNeedsDetails;
    if (paymentType) student.paymentType = paymentType;

    // Update 6. Student ID Card Details
    if (idCardOption !== undefined) student.idCardOption = idCardOption;
    if (idCardNumber !== undefined) student.idCardNumber = idCardNumber;
    if (idCardStatus !== undefined) student.idCardStatus = idCardStatus;
    if (idCardFulfillment !== undefined) student.idCardFulfillment = idCardFulfillment;
    if (idCardFee !== undefined) student.idCardFee = Number(idCardFee);
    if (idCardDeliveryFee !== undefined) student.idCardDeliveryFee = Number(idCardDeliveryFee);
    if (idCardTotalPaid !== undefined) student.idCardTotalPaid = Number(idCardTotalPaid);
    if (idCardPaymentStatus !== undefined) student.idCardPaymentStatus = idCardPaymentStatus;
    if (idCardPaymentMethod !== undefined) student.idCardPaymentMethod = idCardPaymentMethod;
    if (idCardReceiptNumber !== undefined) student.idCardReceiptNumber = idCardReceiptNumber;
    if (idCardDeliveryDetails !== undefined) student.idCardDeliveryDetails = idCardDeliveryDetails;
    if (req.body.idCardRequested !== undefined) student.idCardRequested = req.body.idCardRequested;
    if (req.body.idCardRequestNotes !== undefined) student.idCardRequestNotes = req.body.idCardRequestNotes;

    await student.save();

    // Sync ID card payment record if idCardOption is no_card and paid
    if (student.idCardOption === 'no_card' && student.idCardPaymentStatus === 'Paid') {
      try {
        const idPayAmount = Number(student.idCardTotalPaid) || (student.idCardFulfillment === 'cod' ? ((Number(student.idCardFee) || 500) + (Number(student.idCardDeliveryFee) || 150)) : (Number(student.idCardFee) || 500));
        const existingIdPay = await Payment.findOne({
          studentId: student._id,
          $or: [
            { paymentType: 'ID card fee' },
            { purpose: 'ID card fee' },
            ...(student.idCardReceiptNumber ? [{ receiptNumber: student.idCardReceiptNumber }] : [])
          ]
        });

        if (existingIdPay) {
          existingIdPay.totalAmount = idPayAmount;
          existingIdPay.paymentStatus = 'Paid';
          if (student.idCardPaymentMethod) existingIdPay.paymentMethod = student.idCardPaymentMethod;
          if (student.idCardReceiptNumber) existingIdPay.receiptNumber = student.idCardReceiptNumber;
          await existingIdPay.save();
        } else {
          const currentMonth = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][new Date().getMonth()];
          await Payment.create({
            studentId: student._id,
            studentIdNumber: student.studentId,
            subjects: student.subjects || [],
            totalAmount: idPayAmount,
            month: currentMonth,
            admissionFee: 0,
            monthlyFee: 0,
            paymentType: 'ID card fee',
            purpose: 'ID card fee',
            paymentStatus: 'Paid',
            paymentMethod: student.idCardPaymentMethod || 'Cash',
            receiptNumber: student.idCardReceiptNumber || `REC-ID-${Date.now().toString().slice(-6)}`,
            paymentDate: new Date(),
            createdBy: req.user?._id || null,
            notes: `ID card fee for student ${student.name} (${student.idCardNumber || student.studentId})`
          });
        }

        // Record as institutional income (ExtraIncome)
        await recordStudentIdCardIncome({
          student,
          amount: idPayAmount,
          paymentMethod: student.idCardPaymentMethod || 'Cash',
          receiptNumber: student.idCardReceiptNumber,
          date: new Date()
        });
      } catch (idPaySyncErr) {
        console.error('Error syncing ID card payment record:', idPaySyncErr);
      }
    }

    // Sync registration payment record if admissionFee, monthlyClassFee, or paymentStatus changed
    const admFee = student.admissionFee || 0;
    const monFee = student.monthlyClassFee || 0;
    const totFee = student.totalFee || (admFee + monFee);

    if (totFee > 0 || admFee > 0 || monFee > 0) {
      let pType = 'Monthly Fee';
      if (admFee > 0 && monFee > 0) pType = 'Admission & Monthly Fee';
      else if (admFee > 0) pType = 'Admission Fee';

      const regDate = student.registrationDate || new Date();
      const monthStr = regDate.toLocaleString('en-US', { month: 'long' });

      try {
        const existingRegPay = await Payment.findOne({
          studentId: student._id,
          $or: [
            { paymentType: { $in: ['Admission & Monthly Fee', 'Admission Fee', 'Registration Fee'] } },
            { notes: { $regex: /Registration Fee/i } }
          ]
        });

        if (existingRegPay) {
          existingRegPay.totalAmount = totFee;
          existingRegPay.admissionFee = admFee;
          existingRegPay.monthlyFee = monFee;
          existingRegPay.paymentType = pType;
          existingRegPay.paymentStatus = student.paymentStatus || 'Paid';
          existingRegPay.month = monthStr;
          existingRegPay.subjects = student.subjects || [];
          existingRegPay.paymentDate = regDate;
          await existingRegPay.save();
        } else {
          await Payment.create({
            studentId: student._id,
            studentIdNumber: student.studentId,
            subjects: student.subjects || [],
            totalAmount: totFee,
            admissionFee: admFee,
            monthlyFee: monFee,
            paymentType: pType,
            paymentStatus: student.paymentStatus || 'Paid',
            month: monthStr,
            paymentMethod: 'Cash',
            paymentDate: regDate,
            createdBy: req.user?._id || null,
            notes: `Registration Fee (${pType}) recorded on student admission`
          });
        }
      } catch (paySyncErr) {
        console.error('Error syncing registration payment record:', paySyncErr);
      }

      // Sync 60% teacher commission from student payments
      try {
        await syncTeacherCommissions();
      } catch (syncErr) {
        console.error('Error syncing teacher commissions after student update:', syncErr);
      }
    }

    await student.populate('subjects', 'name price');

    res.status(200).json({
      success: true,
      message: 'Student updated successfully',
      data: student
    });
  } catch (error) {
    console.error('Error updating student:', error);
    console.error('Error stack:', error.stack);
    
    // Handle duplicate key errors (unique constraint violations)
    // Note: Email is no longer unique (allows family members to share email)
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0];
      let message = 'Duplicate entry';
      
      if (field === 'studentId') {
        message = 'This Student ID already exists. Please use a different Student ID.';
      } else {
        message = `${field} already exists`;
      }
      
      return res.status(400).json({
        success: false,
        message: message
      });
    }
    
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update student',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// @desc    Delete student
// @route   DELETE /api/students/:id
// @access  Private
export const deleteStudent = async (req, res) => {
  try {
    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      return res.status(403).json({
        success: false,
        message: 'Permission denied: Teachers cannot delete institute student accounts. Please contact Institute Administration.'
      });
    }

    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    await student.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Student deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Search students for autocomplete (public endpoint)
// @route   GET /api/students/search/autocomplete
// @access  Public
export const searchStudentsForAutocomplete = async (req, res) => {
  try {
    const { query } = req.query;

    if (!query || query.trim().length < 1) {
      return res.status(200).json({
        success: true,
        data: []
      });
    }

    const searchTerm = query.trim().toLowerCase();
    
    // Find students by ID or name (partial match)
    const students = await Student.find({
      $or: [
        { studentId: { $regex: searchTerm, $options: 'i' } },
        { name: { $regex: searchTerm, $options: 'i' } }
      ]
    })
    .select('name studentId email')
    .limit(10)
    .sort({ studentId: 1 });

    // Format results similar to PaymentPage front-end logic
    const suggestions = students.map(student => ({
      _id: student._id,
      name: student.name,
      studentId: student.studentId,
      email: student.email,
      displayText: `${student.name} (ID: ${student.studentId})`
    }));

    res.status(200).json({
      success: true,
      data: suggestions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Temporary debug logging for the Landing Page -> registration -> pending enrollment flow.
// Never logs passwords or personal details (only Mongo ids, status and counts).
const enrollDebug = (...args) => console.log('[ENROLL-DEBUG]', ...args);

// Creates (or re-opens) a PENDING CourseEnrollment for a student who registered from the
// Landing Page "Enroll Now" button. Returns { enrollment, warning } and never throws, so a
// course problem can't break registration, but the reason is reported back to the caller.
const createPendingCourseEnrollment = async (studentObjectId, courseId, options = {}) => {
  if (!courseId) return { enrollment: null, warning: null };
  const paymentRequired = options.paymentRequired !== undefined ? Boolean(options.paymentRequired) : true;
  const notes = options.notes || '';

  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    enrollDebug('enrollment skipped: invalid courseId', courseId);
    return { enrollment: null, warning: 'The selected course link is invalid, so no enrollment request was created.' };
  }

  try {
    const course = await Course.findById(courseId).select('title status totalLessons');
    if (!course) {
      enrollDebug('enrollment skipped: course not found', courseId);
      return { enrollment: null, warning: 'The selected course no longer exists, so no enrollment request was created.' };
    }
    if (course.status !== 'published') {
      enrollDebug('enrollment skipped: course not published', courseId, 'status =', course.status);
      return { enrollment: null, warning: 'The selected course is not open for enrollment right now.' };
    }

    let enrollment = await CourseEnrollment.findOne({ studentId: studentObjectId, courseId: course._id });

    if (enrollment) {
      const current = String(enrollment.status || '').toLowerCase();
      if (current === 'pending') {
        enrollDebug('enrollment already pending', String(enrollment._id));
        return { enrollment, warning: null };
      }
      if (['rejected', 'dropped'].includes(current)) {
        // A new request for a previously rejected/dropped course goes back to the admin queue
        enrollment.status = 'pending';
        enrollment.paymentRequired = paymentRequired;
        if (notes) enrollment.notes = notes;
        enrollment.rejectionReason = '';
        enrollment.approvedBy = null;
        enrollment.approvedAt = null;
        enrollment.enrolledAt = new Date();
        await enrollment.save();
        enrollDebug('enrollment re-opened as pending', String(enrollment._id));
        return { enrollment, warning: null };
      }
      enrollDebug('enrollment skipped: student already has status', current, 'for course', courseId);
      return { enrollment, warning: 'You are already enrolled in this course.' };
    }

    enrollment = await CourseEnrollment.create({
      studentId: studentObjectId,
      courseId: course._id,
      enrollmentType: 'self',
      paymentRequired,
      notes,
      status: 'pending',
      progress: 0,
      completedLessons: [],
      totalLessons: course.totalLessons || 0
    });
    enrollDebug('enrollment created', String(enrollment._id), 'student', String(studentObjectId),
      'course', String(course._id), 'status saved =', enrollment.status,
      'collection =', CourseEnrollment.collection.collectionName, 'db =', mongoose.connection.name);
    return { enrollment, warning: null };
  } catch (enrollError) {
    console.error('[ENROLL-DEBUG] enrollment creation FAILED:', enrollError.message);
    return { enrollment: null, warning: 'Your account was created, but the course enrollment request could not be saved. Please contact the institute.' };
  }
};

// Requests every chosen class. Returns the first request and the first problem, if any.
const requestCourses = async (studentObjectId, courseIds, options) => {
  const results = [];
  for (const id of new Set(courseIds.filter(Boolean).map(String))) {
    results.push(await createPendingCourseEnrollment(studentObjectId, id, options));
  }
  return {
    enrollment: results.find((r) => r.enrollment)?.enrollment || null,
    warning: results.find((r) => r.warning)?.warning || null
  };
};

// @desc    Student portal sign-up: links to existing student registered by Admin via email, or creates account
// @route   POST /api/students/auth/signup
// @access  Public
export const studentAuthSignup = async (req, res) => {
  try {
    const {
      email,
      password,
      firstName,
      lastName,
      studentId,
      contactNumber,
      birthday,
      gender,
      nic,
      whatsappNumber,
      school,
      grade,
      stream,
      medium,
      guardianName,
      guardianContact,
      address,
      city,
      district,
      selectedTeachers,
      selectedSubjects,
      selectedSubjectNames,
      selectedClasses,
      selectedCourseIds, // Classes (courses) picked under each subject on the registration form
      courseId, // New: Course ID for enrollment request
      promoCode,
      studentMode
    } = req.body;
    const resolvedStudentMode = String(studentMode || '').toLowerCase() === 'physical' ? 'physical' : 'online';
    const isPhysicalStudent = resolvedStudentMode === 'physical';
    // Optional promo code: letters, digits, dash and underscore, max 30 chars
    const cleanPromo = String(promoCode || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30);

    enrollDebug('registration request received; courseId =', courseId || '(none)', 'studentMode =', resolvedStudentMode);

    if (!firstName?.trim() || !lastName?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'First name and Last name are required'
      });
    }

    const cleanEmail = email ? email.toLowerCase().trim() : '';
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    const parsedBirthday = birthday ? new Date(birthday) : new Date('2005-01-01');
    const validGender = ['Male', 'Female', 'Other'].includes(gender) ? gender : 'Other';

    // Resolve selected subjects, classes & teachers if provided
    const rawSubjectIds = Array.isArray(selectedSubjects)
      ? selectedSubjects.filter((id) => mongoose.Types.ObjectId.isValid(id))
      : [];
    const rawTeacherIds = Array.isArray(selectedTeachers)
      ? selectedTeachers.filter((id) => mongoose.Types.ObjectId.isValid(id))
      : [];
    const rawClassIds = Array.isArray(selectedClasses)
      ? selectedClasses.filter((id) => mongoose.Types.ObjectId.isValid(id))
      : [];

    let resolvedSubjectIds = [...rawSubjectIds];
    let resolvedSubjectNames = Array.isArray(selectedSubjectNames)
      ? selectedSubjectNames.map((n) => String(n || '').trim()).filter(Boolean)
      : [];
    const pickedCourseIds = Array.isArray(selectedCourseIds)
      ? [...new Set(selectedCourseIds.map(String))]
      : [];
    let classTeacherIds = [];
    // The registration form sends subject names and the classes picked under them. Keep just
    // the subjects and classes offered for this student's grade and stream.
    if (resolvedSubjectNames.length > 0 && !rawSubjectIds.length && !rawTeacherIds.length && !rawClassIds.length) {
      const resolved = await resolveRegistrationSubjects({
        grade,
        stream,
        names: resolvedSubjectNames,
        classIds: courseId ? [...pickedCourseIds, courseId] : pickedCourseIds,
        studentMode: resolvedStudentMode
      });
      if (resolved.names.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Please select subjects that belong to your grade and stream.'
        });
      }
      if (pickedCourseIds.some((id) => !resolved.classIds.includes(id))) {
        return res.status(400).json({
          success: false,
          code: 'CLASSES_CHANGED',
          message: 'A class you chose is no longer available. Please check your classes and try again.'
        });
      }
      if (resolved.withoutClass.length > 0) {
        return res.status(400).json({
          success: false,
          code: 'CLASSES_CHANGED',
          message: `Please choose a class for ${resolved.withoutClass.join(', ')}.`
        });
      }
      resolvedSubjectNames = resolved.names;
      resolvedSubjectIds = resolved.subjectIds;
      classTeacherIds = resolved.teacherIds;
    } else if (pickedCourseIds.length > 0) {
      return res.status(400).json({ success: false, message: 'Please select the subjects of your classes.' });
    }
    let resolvedTeacherNames = [];
    let resolvedSubjectPrices = [];
    let resolvedTotalPrice = 0;

    if (rawClassIds.length > 0) {
      const ClassModel = mongoose.model('Class');
      const matchedClasses = await ClassModel.find({ _id: { $in: rawClassIds } })
        .populate('subjectId', 'name monthlyFee price')
        .populate('teacherId', 'name');
      matchedClasses.forEach((cls) => {
        if (cls.subjectId?._id) {
          resolvedSubjectIds.push(String(cls.subjectId._id));
        }
        if (cls.teacherId?.name && !resolvedTeacherNames.includes(cls.teacherId.name)) {
          resolvedTeacherNames.push(cls.teacherId.name);
        }
      });
    }

    resolvedSubjectIds = Array.from(new Set(resolvedSubjectIds));

    if (resolvedSubjectIds.length > 0) {
      const matchedSubjects = await Subject.find({ _id: { $in: resolvedSubjectIds } })
        .populate('conductedBy', 'name');
      matchedSubjects.forEach((subj) => {
        if (subj.name && !resolvedSubjectNames.includes(subj.name)) {
          resolvedSubjectNames.push(subj.name);
        }
        if (subj.conductedBy?.name && !resolvedTeacherNames.includes(subj.conductedBy.name)) {
          resolvedTeacherNames.push(subj.conductedBy.name);
        }
        const price = Number(subj.monthlyFee || subj.price || 0);
        resolvedSubjectPrices.push({ subjectId: subj._id, price });
        resolvedTotalPrice += price;
      });
    }
    resolvedSubjectNames = Array.from(new Set(resolvedSubjectNames));

    if (rawTeacherIds.length > 0 || classTeacherIds.length > 0) {
      const matchedTeachers = await Employee.find({ _id: { $in: [...rawTeacherIds, ...classTeacherIds] } }).select('name');
      matchedTeachers.forEach((t) => {
        if (t.name && !resolvedTeacherNames.includes(t.name)) {
          resolvedTeacherNames.push(t.name);
        }
      });
    }

    // Check if an existing student was already registered by Admin with this email.
    // Emails may be shared by siblings, so only link to a record that is either the same
    // person (same first + last name) or an Admin-created record that was never registered.
    // Previously ANY student with the same email was taken over (their name/mobile overwritten)
    // and the course enrollment was never created on this path.
    let student = null;
    if (cleanEmail) {
      const sameEmail = await Student.find({ email: cleanEmail });
      const norm = (v) => String(v || '').trim().toLowerCase();
      const isSamePerson = (s) =>
        (norm(s.firstName) === norm(firstName) && norm(s.lastName) === norm(lastName)) ||
        norm(s.name) === norm(fullName);
      student = sameEmail.find(isSamePerson) || sameEmail.find((s) => !s.isRegistered) || null;
    }

    // If not found by email and studentId was entered, check by studentId
    if (!student && studentId && studentId.trim()) {
      student = await Student.findOne({ studentId: studentId.trim() });
    }
    enrollDebug('existing student match:', student ? String(student._id) : 'none (new student)');

    if (student) {
      // Existing student enrolled by Admin! Link their account and update registration details
      // Don't set password - will be set during approval
      student.isRegistered = true;
      student.firstName = firstName.trim();
      student.lastName = lastName.trim();
      if (fullName && (!student.name || student.name.toLowerCase() === 'student')) {
        student.name = fullName;
      }
      if (cleanEmail && student.email !== cleanEmail) {
        student.email = cleanEmail;
      }
      if (contactNumber?.trim()) student.mobile = contactNumber.trim();
      if (birthday && !isNaN(parsedBirthday.getTime())) student.birthday = parsedBirthday;
      if (gender && ['Male', 'Female', 'Other'].includes(gender)) student.gender = gender;
      if (nic?.trim()) student.nic = nic.trim();
      if (whatsappNumber?.trim()) student.whatsappNumber = whatsappNumber.trim();
      if (school?.trim()) student.school = school.trim();
      if (grade?.trim()) student.grade = grade.trim();
      if (stream?.trim()) student.stream = canonicalStream(stream);
      if (medium?.trim()) student.medium = medium.trim();
      if (guardianName?.trim()) student.guardianName = guardianName.trim();
      if (guardianContact?.trim()) student.guardianTelephone = guardianContact.trim();
      if (address?.trim()) {
        student.address = address.trim();
        student.guardianAddress = address.trim();
      }
      if (city?.trim()) student.city = city.trim();
      if (district?.trim()) student.district = district.trim();
      if (cleanPromo && !student.promoCode) student.promoCode = cleanPromo;
      if (resolvedSubjectIds.length > 0) {
        student.subjects = Array.from(
          new Set([...(student.subjects || []).map(String), ...resolvedSubjectIds])
        );
        if (resolvedSubjectPrices.length > 0 && (!student.subjectPrices || student.subjectPrices.length === 0)) {
          student.subjectPrices = resolvedSubjectPrices;
          student.totalPrice = resolvedTotalPrice;
        }
      }
      if (resolvedSubjectNames.length > 0) {
        const existingNames = String(student.subject || '')
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean);
        student.subject = Array.from(new Set([...existingNames, ...resolvedSubjectNames])).join(', ');
      }
      if (resolvedTeacherNames.length > 0) {
        student.teacherName = resolvedTeacherNames.join(', ');
      }

      const wasActiveAdminRecord = student.registrationStatus === 'Active';
      if (studentMode !== undefined) {
        student.studentMode = resolvedStudentMode;
      }
      if (!wasActiveAdminRecord) {
        student.registrationStatus = 'Pending';
        student.rejectedAt = null;
        student.rejectionReason = '';
      }

      await student.save();
      enrollDebug('existing student record updated', String(student._id), 'registrationStatus =', student.registrationStatus, 'studentMode =', student.studentMode);

      const enrollOpts = isPhysicalStudent
        ? { paymentRequired: false, notes: 'Physical student sign-up request (fees managed offline)' }
        : { paymentRequired: true };
      const linkedEnrollment = await requestCourses(student._id, [courseId, ...pickedCourseIds], enrollOpts);

      const populatedStudent = await Student.findById(student._id)
        .populate('subjects', 'name category price description duration image')
        .populate('subjectPrices.subjectId', 'name price');

      if (!wasActiveAdminRecord) {
        return res.status(200).json({
          success: true,
          message: linkedEnrollment.enrollment && !linkedEnrollment.warning
            ? 'Your registration and course enrollment request have been submitted for approval. You will receive login credentials after approval.'
            : 'Your registration details have been updated and submitted for Super Admin approval.',
          isLinkedToAdminRecord: false,
          data: populatedStudent,
          enrollment: linkedEnrollment.enrollment,
          enrollmentWarning: linkedEnrollment.warning
        });
      }

      return res.status(200).json({
        success: true,
        message: linkedEnrollment.enrollment && !linkedEnrollment.warning
          ? 'Your portal account has been linked to your institute enrollment and your course enrollment request has been submitted for approval.'
          : 'Your portal account has been linked to your institute enrollment!',
        isLinkedToAdminRecord: true,
        token: generateStudentToken(student._id),
        data: populatedStudent,
        enrollment: linkedEnrollment.enrollment,
        enrollmentWarning: linkedEnrollment.warning
      });
    }

    // New student not yet in DB - generate official EDV-STU-XXXXX ID
    const generatedStudentId = (studentId && studentId.trim() && studentId !== 'Auto-generated')
      ? studentId.trim()
      : await generateEdvoraStudentId();

    const newStudent = await Student.create({
      name: fullName || 'New Student',
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      studentId: generatedStudentId,
      registrationStatus: 'Pending',
      studentMode: resolvedStudentMode,
      ...(cleanEmail ? { email: cleanEmail } : {}),
      // Password will be set during approval - don't set it here
      birthday: !isNaN(parsedBirthday.getTime()) ? parsedBirthday : new Date('2005-01-01'),
      gender: validGender,
      nic: nic?.trim() || '',
      mobile: contactNumber?.trim() || whatsappNumber?.trim() || '',
      whatsappNumber: whatsappNumber?.trim() || '',
      school: school?.trim() || '',
      grade: grade?.trim() || '',
      stream: canonicalStream(stream),
      medium: medium?.trim() || '',
      guardianName: guardianName?.trim() || '',
      guardianTelephone: guardianContact?.trim() || '',
      guardianAddress: address?.trim() || '',
      address: address?.trim() || '',
      city: city?.trim() || '',
      district: district?.trim() || '',
      promoCode: cleanPromo,
      isRegistered: true,
      subject: resolvedSubjectNames.join(', '),
      teacherName: resolvedTeacherNames.join(', '),
      subjects: resolvedSubjectIds,
      subjectPrices: resolvedSubjectPrices,
      totalPrice: resolvedTotalPrice
    });

    const populatedNew = await Student.findById(newStudent._id)
      .populate('subjects', 'name category price description duration image')
      .populate('subjectPrices.subjectId', 'name price');

    enrollDebug('student record created', String(newStudent._id), 'registrationStatus =', newStudent.registrationStatus);

    // One pending request per chosen class; approval gives access to exactly these
    const enrollOpts = isPhysicalStudent
      ? { paymentRequired: false, notes: 'Physical student sign-up request (fees managed offline)' }
      : { paymentRequired: true };
    const { enrollment: enrollmentData, warning: enrollmentWarning } =
      await requestCourses(newStudent._id, [courseId, ...pickedCourseIds], enrollOpts);

    res.status(201).json({
      success: true,
      message: enrollmentData 
        ? 'Account created successfully! Your enrollment request has been submitted for approval. You will receive login credentials after approval.'
        : 'Account created successfully! Admin will assign your courses.',
      isLinkedToAdminRecord: false,
      // Don't return token - student can't login until approved
      data: populatedNew,
      enrollment: enrollmentData,
      enrollmentWarning
    });
  } catch (error) {
    console.error('Error in studentAuthSignup:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to complete registration'
    });
  }
};

// @desc    Student portal sign-in: signs in using email or Student ID
// @route   POST /api/students/auth/signin
// @access  Public
export const studentAuthSignin = async (req, res) => {
  try {
    const { identifier, studentId, password } = req.body;
    const rawId = (identifier || studentId || '').trim();

    if (!rawId || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your Student ID and password.'
      });
    }

    const clean = rawId;
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isObjectId = mongoose.Types.ObjectId.isValid(clean);

    const query = {
      $or: [
        { studentId: { $regex: `^${escaped}$`, $options: 'i' } },
        { username: clean.toLowerCase() },
        ...(isObjectId ? [{ _id: clean }] : [])
      ]
    };

    let student = await Student.findOne(query)
      .select('+password')
      .populate('subjects', 'name category price description duration image')
      .populate('subjectPrices.subjectId', 'name price');

    // Email login: siblings may share an email, so pick the active account
    // whose password matches.
    if (!student && clean.includes('@')) {
      const candidates = await Student.find({ email: clean.toLowerCase() })
        .select('+password')
        .populate('subjects', 'name category price description duration image')
        .populate('subjectPrices.subjectId', 'name price');
      for (const c of candidates) {
        if (c.registrationStatus === 'Active' && c.password && await c.comparePassword(password)) {
          student = c;
          break;
        }
      }
      if (!student && candidates.length > 0) {
        const anyActive = candidates.some((c) => c.registrationStatus === 'Active');
        return res.status(anyActive ? 401 : 403).json({
          success: false,
          isPendingApproval: !anyActive,
          message: anyActive
            ? 'මුරපදය වැරදියි. කරුණාකර නැවත උත්සාහ කරන්න.'
            : 'ඔබගේ ලියාපදිංචිය තවම අනුමත කර නැත. අනුමත වූ පසු SMS මගින් දැනුම් දෙනු ලැබේ.'
        });
      }
    }

    if (!student) {
      // Check if this belongs to an Administrator or Staff member
      try {
        const adminOrEmployee = await Admin.findOne({ email: clean.toLowerCase() }) ||
                                await Employee.findOne({ email: clean.toLowerCase() });
        if (adminOrEmployee) {
          return res.status(400).json({
            success: false,
            isAdminAccount: true,
            message: `"${clean}" is registered as an Administrator / Staff account. Please sign in via the Admin Portal at /admin/login.`
          });
        }
      } catch (checkErr) {
        // Continue to default 404
      }

      if (clean.includes('@')) {
        return res.status(404).json({
          success: false,
          message: 'මෙම ඊමේල් ලිපිනයට ගිණුමක් හමු නොවීය. ඔබගේ Student ID එක භාවිතා කර බලන්න.'
        });
      }

      return res.status(404).json({
        success: false,
        message: `No student record found for Student ID "${clean}". Please verify your Student ID was registered by the Admin.`
      });
    }

    // Check if student registration is still pending Super Admin approval
    if (student.registrationStatus !== 'Active') {
      return res.status(403).json({
        success: false,
        isPendingApproval: true,
        message: 'ඔබගේ ලියාපදිංචිය තවම අනුමත කර නැත. අනුමත වූ පසු SMS මගින් දැනුම් දෙනු ලැබේ.'
      });
    }

    // Check if student has a password set
    if (!student.password) {
      return res.status(401).json({
        success: false,
        message: 'No password set. Please contact the administrator to set your login credentials.'
      });
    }

    // Verify password
    const isMatch = await student.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'මුරපදය වැරදියි. කරුණාකර නැවත උත්සාහ කරන්න.'
      });
    }

    // Single-Device Session Lock: create a fresh session id that immediately invalidates any prior device
    const newSessionId = crypto.randomBytes(24).toString('hex');
    const deviceName = parseStudentDeviceName(req.get('user-agent'));
    const ip = getStudentClientIp(req);
    const now = new Date();
    const previousSessionRevoked = Boolean(student.activeSessionId);

    await Student.updateOne(
      { _id: student._id },
      {
        $set: {
          activeSessionId: newSessionId,
          activeDeviceName: deviceName,
          activeSessionIp: ip,
          lastLoginAt: now
        }
      }
    );

    // Revoke any active video playback sessions from a previously logged-in device
    VideoSession.updateMany(
      { studentId: student._id, isActive: true },
      { $set: { isActive: false, endedAt: now } }
    ).catch(() => {});

    const safeStudent = student.toObject();
    delete safeStudent.password;
    delete safeStudent.activeSessionId;
    safeStudent.activeDeviceName = deviceName;
    safeStudent.lastLoginAt = now;

    res.status(200).json({
      success: true,
      message: previousSessionRevoked
        ? 'Welcome back! Your previous device session has been signed out.'
        : 'Welcome back!',
      previousSessionRevoked,
      activeDeviceName: deviceName,
      token: generateStudentToken(student._id, newSessionId),
      data: safeStudent
    });
  } catch (error) {
    console.error('Error in studentAuthSignin:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Login failed'
    });
  }
};

// @desc    Student portal sign-out: clears active single-device session
// @route   POST /api/students/auth/signout
// @access  Private (Student)
export const studentAuthSignout = async (req, res) => {
  try {
    const now = new Date();
    const sid = req.studentSessionId || '';
    const filter = sid
      ? { _id: req.student._id, activeSessionId: sid }
      : { _id: req.student._id };

    await Student.updateOne(filter, { $set: { activeSessionId: '' } });
    VideoSession.updateMany(
      { studentId: req.student._id, isActive: true },
      { $set: { isActive: false, endedAt: now } }
    ).catch(() => {});

    res.status(200).json({
      success: true,
      message: 'Signed out successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to sign out'
    });
  }
};

// @desc    Lightweight heartbeat to confirm this device still holds the active student session
// @route   GET /api/students/auth/session-check
// @access  Private (Student)
export const studentSessionCheck = async (req, res) => {
  res.status(200).json({
    success: true,
    active: true,
    deviceName: req.student?.activeDeviceName || '',
    lastLoginAt: req.student?.lastLoginAt || null
  });
};

// @desc    Get complete student profile for Student Portal by ID, studentId, or email
// @route   GET /api/students/portal/:identifier
// @access  Public
export const getStudentPortalProfile = async (req, res) => {
  try {
    const { identifier } = req.params;
    if (!identifier) {
      return res.status(400).json({ success: false, message: 'Identifier is required' });
    }

    const clean = identifier.trim();
    const isObjectId = mongoose.Types.ObjectId.isValid(clean);

    const query = {
      $or: [
        { studentId: { $regex: `^${clean}$`, $options: 'i' } },
        { email: clean.toLowerCase() },
        ...(isObjectId ? [{ _id: clean }] : [])
      ]
    };

    const student = await Student.findOne(query)
      .populate('subjects', 'name category price description duration image')
      .populate('subjectPrices.subjectId', 'name price');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found'
      });
    }

    res.status(200).json({
      success: true,
      data: student
    });
  } catch (error) {
    console.error('Error in getStudentPortalProfile:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Add a subject and class enrollment to an existing student
// @route   POST /api/students/:id/add-subject
// @access  Private
export const addSubjectToStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    const {
      subject,
      teacherName,
      classType,
      classDay,
      classTime,
      classLocation,
      registrationDate,
      registrationStatus,
      cardType,
      paymentStatus,
      admissionFee,
      monthlyClassFee,
      totalFee
    } = req.body;

    if (!subject || !subject.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Subject is required'
      });
    }

    const cleanSubject = subject.trim();
    let foundSubject = await Subject.findOne({
      $or: [
        ...(mongoose.Types.ObjectId.isValid(cleanSubject) ? [{ _id: cleanSubject }] : []),
        { name: { $regex: `^${cleanSubject}$`, $options: 'i' } }
      ]
    });
    if (!foundSubject) {
      foundSubject = await Subject.findOne({
        name: { $regex: cleanSubject, $options: 'i' }
      });
    }

    const subjectName = foundSubject ? foundSubject.name : cleanSubject;
    const subjectId = foundSubject ? foundSubject._id : null;

    // Check if student is already enrolled in this subject
    const alreadyEnrolled = (student.subjects && student.subjects.some(
      (s) => s && s.toString() === (subjectId ? subjectId.toString() : '')
    )) || (student.enrolledSubjects && student.enrolledSubjects.some(
      (es) => es.subjectName && es.subjectName.toLowerCase() === subjectName.toLowerCase()
    )) || (student.subject && student.subject.toLowerCase().split(',').map(s => s.trim()).includes(subjectName.toLowerCase()));

    if (alreadyEnrolled) {
      return res.status(400).json({
        success: false,
        message: `Student is already enrolled in ${subjectName}`
      });
    }

    const regCardType = ['Full Card', 'Half Card', 'Free Card'].includes(cardType) ? cardType : 'Full Card';
    const admFee = parseFloat(admissionFee) || 0;
    let monFee = 0;
    if (regCardType === 'Free Card') {
      monFee = 0;
    } else if (monthlyClassFee !== undefined && monthlyClassFee !== '') {
      monFee = parseFloat(monthlyClassFee) || 0;
    } else if (foundSubject) {
      const baseSubPrice = foundSubject.price || 0;
      monFee = regCardType === 'Half Card' ? Math.round((baseSubPrice / 2) * 100) / 100 : baseSubPrice;
    }
    const totFee = totalFee !== undefined ? (parseFloat(totalFee) || 0) : Math.round((admFee + monFee) * 100) / 100;

    // Ensure enrolledSubjects array exists
    if (!student.enrolledSubjects) {
      student.enrolledSubjects = [];
    }

    // If enrolledSubjects is currently empty but student has an existing subject, backfill the existing one
    if (student.enrolledSubjects.length === 0 && student.subject) {
      const firstSub = await Subject.findOne({
        $or: [
          ...(student.subjects && student.subjects.length > 0 && student.subjects[0] ? [{ _id: student.subjects[0] }] : []),
          { name: { $regex: `^${student.subject.trim()}$`, $options: 'i' } }
        ]
      });
      student.enrolledSubjects.push({
        subjectId: firstSub ? firstSub._id : (student.subjects?.[0] || null),
        subjectName: student.subject,
        teacherName: student.teacherName || '',
        classType: student.classType || 'Online',
        classDay: student.classDay || 'Saturday',
        classTime: student.classTime || '',
        classLocation: student.classLocation || '',
        admissionFee: student.admissionFee || 0,
        monthlyClassFee: student.monthlyClassFee || 0,
        totalFee: student.totalFee || 0,
        registrationDate: student.registrationDate || student.createdAt || new Date(),
        registrationStatus: student.registrationStatus || 'Active',
        paymentStatus: student.paymentStatus || 'Pending',
        enrolledAt: student.registrationDate || student.createdAt || new Date()
      });
    }

    // Add new subject to subjects array
    if (subjectId) {
      if (!student.subjects) student.subjects = [];
      student.subjects.push(subjectId);

      if (!student.subjectPrices) student.subjectPrices = [];
      student.subjectPrices.push({
        subjectId: subjectId,
        price: monFee
      });
    }

    // Add new enrollment record
    const regDateValue = registrationDate ? new Date(registrationDate) : new Date();
    student.enrolledSubjects.push({
      subjectId: subjectId,
      subjectName: subjectName,
      teacherName: (teacherName || (foundSubject?.conductedBy?.name || '')).trim(),
      classType: classType || 'Physical',
      classDay: classDay || 'Saturday',
      classTime: classTime || '',
      classLocation: (classLocation || '').trim(),
      admissionFee: admFee,
      monthlyClassFee: monFee,
      totalFee: totFee,
      cardType: regCardType,
      registrationDate: isNaN(regDateValue.getTime()) ? new Date() : regDateValue,
      registrationStatus: registrationStatus || 'Active',
      paymentStatus: paymentStatus || 'Pending',
      enrolledAt: new Date()
    });

    // Update comma-separated subject string
    if (student.subject && student.subject.trim()) {
      student.subject = `${student.subject.trim()}, ${subjectName}`;
    } else {
      student.subject = subjectName;
    }

    // Update total fees
    student.totalFee = Math.round(((student.totalFee || 0) + totFee) * 100) / 100;
    student.totalPrice = student.totalFee;

    await student.save();

    // Auto-record Payment for this new subject enrollment
    let createdPayment = null;
    if (totFee > 0 || monFee > 0 || admFee > 0) {
      try {
        let pType = 'Monthly Fee';
        if (admFee > 0 && monFee > 0) {
          pType = 'Admission & Monthly Fee';
        } else if (admFee > 0) {
          pType = 'Admission Fee';
        } else {
          pType = 'Monthly Fee';
        }

        const effectivePaymentDate = isNaN(regDateValue.getTime()) ? new Date() : regDateValue;
        const monthName = effectivePaymentDate.toLocaleString('en-US', { month: 'long' });

        createdPayment = await Payment.create({
          studentId: student._id,
          studentIdNumber: student.studentId,
          subjects: subjectId ? [subjectId] : [],
          totalAmount: totFee,
          admissionFee: admFee,
          monthlyFee: monFee,
          paymentType: pType,
          paymentStatus: paymentStatus || 'Pending',
          month: monthName,
          paymentMethod: req.body.paymentMethod || 'Cash',
          paymentDate: effectivePaymentDate,
          createdBy: req.user?._id || null,
          notes: `Subject enrollment fee (${pType}) for ${subjectName}`
        });
        console.log(`[addSubjectToStudent] Recorded Payment ${createdPayment._id} for student ${student.studentId} (${subjectName})`);
      } catch (payErr) {
        console.error('Error creating payment record in addSubjectToStudent:', payErr);
      }

      // Sync 60% teacher commission from newly added subject payment
      try {
        await syncTeacherCommissions();
      } catch (syncErr) {
        console.error('Error syncing teacher commissions after adding subject:', syncErr);
      }
    }

    const populatedStudent = await Student.findById(student._id)
      .populate('subjects', 'name price')
      .populate('subjectPrices.subjectId', 'name price');

    res.status(200).json({
      success: true,
      message: `Subject "${subjectName}" added successfully to student!`,
      data: populatedStudent,
      payment: createdPayment
    });
  } catch (error) {
    console.error('Error adding subject to student:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to add subject'
    });
  }
};

// @desc    Remove / Drop a subject from an existing student
// @route   POST /api/students/:id/remove-subject
// @access  Private
export const removeSubjectFromStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    const { subject, subjectId, enrollmentId } = req.body;

    if (!subject && !subjectId && !enrollmentId) {
      return res.status(400).json({
        success: false,
        message: 'Subject name or ID is required to remove'
      });
    }

    // If enrolledSubjects is empty but student has an existing subject string, initialize enrolledSubjects first
    if ((!student.enrolledSubjects || student.enrolledSubjects.length === 0) && student.subject) {
      const firstSub = await Subject.findOne({
        $or: [
          ...(student.subjects && student.subjects.length > 0 && student.subjects[0] ? [{ _id: student.subjects[0] }] : []),
          { name: { $regex: `^${student.subject.trim()}$`, $options: 'i' } }
        ]
      });
      student.enrolledSubjects = [{
        subjectId: firstSub ? firstSub._id : (student.subjects?.[0] || null),
        subjectName: student.subject,
        teacherName: student.teacherName || '',
        classType: student.classType || 'Online',
        classDay: student.classDay || 'Saturday',
        classTime: student.classTime || '',
        classLocation: student.classLocation || '',
        admissionFee: student.admissionFee || 0,
        monthlyClassFee: student.monthlyClassFee || 0,
        totalFee: student.totalFee || 0,
        registrationDate: student.registrationDate || student.createdAt || new Date(),
        registrationStatus: student.registrationStatus || 'Active',
        paymentStatus: student.paymentStatus || 'Pending',
        enrolledAt: student.registrationDate || student.createdAt || new Date()
      }];
    }

    let targetSubjectName = subject ? subject.trim() : '';
    let targetSubjectId = subjectId ? subjectId.toString() : '';

    // Remove from enrolledSubjects
    let removedRecord = null;
    if (student.enrolledSubjects && student.enrolledSubjects.length > 0) {
      const idx = student.enrolledSubjects.findIndex((es) => {
        if (enrollmentId && es._id && es._id.toString() === enrollmentId.toString()) return true;
        if (targetSubjectId && es.subjectId && es.subjectId.toString() === targetSubjectId) return true;
        if (targetSubjectName && es.subjectName && es.subjectName.toLowerCase() === targetSubjectName.toLowerCase()) return true;
        return false;
      });

      if (idx !== -1) {
        removedRecord = student.enrolledSubjects.splice(idx, 1)[0];
        if (!targetSubjectName && removedRecord.subjectName) {
          targetSubjectName = removedRecord.subjectName;
        }
        if (!targetSubjectId && removedRecord.subjectId) {
          targetSubjectId = removedRecord.subjectId.toString();
        }
      }
    }

    // Also look up Subject by name if targetSubjectId is still not found
    if (!targetSubjectId && targetSubjectName) {
      const foundSub = await Subject.findOne({ name: { $regex: `^${targetSubjectName}$`, $options: 'i' } });
      if (foundSub) {
        targetSubjectId = foundSub._id.toString();
      }
    }

    // Remove from student.subjects array
    if (student.subjects && student.subjects.length > 0) {
      student.subjects = student.subjects.filter((sub) => {
        const idStr = sub?._id ? sub._id.toString() : sub.toString();
        if (targetSubjectId && idStr === targetSubjectId) return false;
        return true;
      });
    }

    // Remove from student.subjectPrices array
    if (student.subjectPrices && student.subjectPrices.length > 0) {
      student.subjectPrices = student.subjectPrices.filter((sp) => {
        const spId = sp.subjectId?._id ? sp.subjectId._id.toString() : sp.subjectId?.toString();
        if (targetSubjectId && spId === targetSubjectId) return false;
        return true;
      });
    }

    // Update comma-separated student.subject string and sync primary class info
    if (student.enrolledSubjects && student.enrolledSubjects.length > 0) {
      student.subject = student.enrolledSubjects.map((es) => es.subjectName).filter(Boolean).join(', ');
      const primary = student.enrolledSubjects[0];
      student.teacherName = primary.teacherName || '';
      student.classType = primary.classType || 'Online';
      student.classDay = primary.classDay || 'Saturday';
      student.classTime = primary.classTime || '';
      student.classLocation = primary.classLocation || '';
      student.monthlyClassFee = primary.monthlyClassFee || 0;
      
      const admissionFee = student.admissionFee || 0;
      const totalMonthly = student.enrolledSubjects.reduce((sum, es) => sum + (es.monthlyClassFee || 0), 0);
      student.totalFee = Math.round((admissionFee + totalMonthly) * 100) / 100;
      student.totalPrice = student.totalFee;
    } else {
      // If student has no subjects left
      student.subject = '';
      student.teacherName = '';
      student.classTime = '';
      student.classLocation = '';
      student.monthlyClassFee = 0;
      student.totalFee = student.admissionFee || 0;
      student.totalPrice = student.totalFee;
    }

    await student.save();

    // If there is an unpaid/pending payment for the dropped subject, clean it up
    try {
      if (targetSubjectId) {
        const pendingPayment = await Payment.findOne({
          studentId: student._id,
          paymentStatus: 'Pending',
          subjects: new mongoose.Types.ObjectId(targetSubjectId)
        });
        if (pendingPayment) {
          await pendingPayment.deleteOne();
          console.log(`[removeSubjectFromStudent] Removed pending payment ${pendingPayment._id} for dropped subject ${targetSubjectName}`);
        }
      }
    } catch (cleanPayErr) {
      console.error('Error cleaning up pending payment on remove subject:', cleanPayErr);
    }

    // Sync teacher commissions
    try {
      await syncTeacherCommissions();
    } catch (syncErr) {
      console.error('Error syncing teacher commissions after removeSubjectFromStudent:', syncErr);
    }

    const populatedStudent = await Student.findById(student._id)
      .populate('subjects', 'name price')
      .populate('subjectPrices.subjectId', 'name price');

    res.status(200).json({
      success: true,
      message: `Subject "${targetSubjectName || 'Class'}" removed successfully from student!`,
      data: populatedStudent
    });
  } catch (error) {
    console.error('Error removing subject from student:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to remove subject'
    });
  }
};

// @desc    Self-enroll in a subject by paying from the student portal
// @route   POST /api/students/enroll-subject
// @access  Private (Student)
export const studentSelfEnrollSubject = async (req, res) => {
  try {
    const student = await Student.findById(req.student._id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const {
      subjectId,
      subjectName: reqSubjectName,
      teacherName: reqTeacherName,
      paymentDetails,
      classType: reqClassType,
      classDay: reqClassDay,
      classTime: reqClassTime,
      classLocation: reqClassLocation
    } = req.body;

    // Support selecting a teacher's subject by name when no Subject doc exists yet
    if (!subjectId && reqSubjectName && String(reqSubjectName).trim()) {
      const cleanName = String(reqSubjectName).trim();
      if (student.studentMode === 'physical') {
        const subRx = new RegExp(cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        const matchingCourses = await Course.find({ title: subRx, status: { $ne: 'archived' } }).select('_id').lean();
        for (const mc of matchingCourses) {
          await createPendingCourseEnrollment(student._id, mc._id, {
            paymentRequired: false,
            notes: 'Physical student subject access request (fees managed offline)'
          });
        }
        return res.status(200).json({
          success: true,
          pending: true,
          message: `Access request for ${cleanName} submitted! An Admin or Teacher will verify your physical class enrollment and grant access.`,
          data: { pendingSubjectName: cleanName }
        });
      }
      const existingNames = String(student.subject || '')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      const alreadyByName = existingNames.some((n) => n.toLowerCase() === cleanName.toLowerCase());
      if (!alreadyByName) {
        student.subject = [...existingNames, cleanName].join(', ');
        if (!Array.isArray(student.enrolledSubjects)) student.enrolledSubjects = [];
        student.enrolledSubjects.push({
          subjectName: cleanName,
          teacherName: String(reqTeacherName || '').trim(),
          classType: reqClassType || student.classType || 'Online',
          registrationDate: new Date(),
          registrationStatus: 'Active',
          paymentStatus: 'Pending',
          enrolledAt: new Date(),
        });
        if (reqTeacherName && String(reqTeacherName).trim()) {
          const existingTeachers = String(student.teacherName || '')
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean);
          student.teacherName = Array.from(new Set([...existingTeachers, String(reqTeacherName).trim()])).join(', ');
        }
        await student.save();
      }
      const populatedStudent = await Student.findById(student._id)
        .populate('subjects', 'name category price description duration image');
      return res.status(200).json({
        success: true,
        message: alreadyByName ? `You are already enrolled in ${cleanName}` : `${cleanName} added to your subjects!`,
        data: {
          student: getStudentProfileData(populatedStudent)
        }
      });
    }

    if (!subjectId) {
      return res.status(400).json({ success: false, message: 'Subject ID or Subject Name is required' });
    }

    let subject = await Subject.findById(subjectId).populate('conductedBy', 'name');
    if (!subject) {
      // Fallback: check GradeSubject catalog (from Academic Management > Grades & Subjects)
      const catalogSubject = await GradeSubject.findById(subjectId).populate('gradeId', 'name');
      if (!catalogSubject) {
        return res.status(404).json({ success: false, message: 'Subject not found' });
      }
      const catalogGrade = String(catalogSubject.gradeId?.name || '').trim();
      // Reuse a matching Subject allocation if one exists
      subject = await Subject.findOne({
        $or: [
          { gradeSubjectId: catalogSubject._id },
          {
            name: new RegExp(`^${catalogSubject.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
            ...(catalogGrade ? { grade: new RegExp(`^${catalogGrade.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } : {}),
          },
        ],
      }).populate('conductedBy', 'name');

      if (!subject) {
        // Enroll student by catalog subject name & fee (no teacher allocated yet)
        const cleanName = String(catalogSubject.name).trim();
        if (student.studentMode === 'physical') {
          const subRx = new RegExp(cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
          const matchingCourses = await Course.find({ title: subRx, status: { $ne: 'archived' } }).select('_id').lean();
          for (const mc of matchingCourses) {
            await createPendingCourseEnrollment(student._id, mc._id, {
              paymentRequired: false,
              notes: 'Physical student subject access request (fees managed offline)'
            });
          }
          return res.status(200).json({
            success: true,
            pending: true,
            message: `Access request for ${cleanName} submitted! An Admin or Teacher will verify your physical class enrollment and grant access.`,
            data: { pendingSubjectName: cleanName }
          });
        }
        const fee = Number(catalogSubject.monthlyFee) || 0;
        const existingNames = String(student.subject || '')
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean);
        const alreadyByName = existingNames.some((n) => n.toLowerCase() === cleanName.toLowerCase());
        if (!alreadyByName) {
          student.subject = [...existingNames, cleanName].join(', ');
          if (!Array.isArray(student.enrolledSubjects)) student.enrolledSubjects = [];
          student.enrolledSubjects.push({
            subjectName: cleanName,
            teacherName: String(reqTeacherName || '').trim(),
            monthlyClassFee: fee,
            classType: reqClassType || student.classType || 'Online',
            registrationDate: new Date(),
            registrationStatus: 'Active',
            paymentStatus: 'Pending',
            enrolledAt: new Date(),
          });
          await student.save();
        }
        const populatedStudent = await Student.findById(student._id)
          .populate('subjects', 'name category price description duration image');
        return res.status(200).json({
          success: true,
          message: alreadyByName
            ? `You are already enrolled in ${cleanName}`
            : `Enrolled successfully in ${cleanName}!`,
          data: {
            student: getStudentProfileData(populatedStudent),
          },
        });
      }
    }

    // Physical students: do NOT create Payment records or auto-enroll; create pending CourseEnrollment(s) for Admin/Teacher verification
    if (student.studentMode === 'physical') {
      const courseOr = [{ subjectId: subject._id }];
      if (subject.name) {
        const subRx = new RegExp(subject.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        courseOr.push({ title: subRx });
      }
      const matchingCourses = await Course.find({ $or: courseOr, status: { $ne: 'archived' } }).select('_id').lean();
      for (const mc of matchingCourses) {
        await createPendingCourseEnrollment(student._id, mc._id, {
          paymentRequired: false,
          notes: 'Physical student subject access request (fees managed offline)'
        });
      }
      return res.status(200).json({
        success: true,
        pending: true,
        message: `Access request for ${subject.name} submitted! An Admin or Teacher will verify your physical class enrollment and grant access.`,
        data: { pendingSubjectId: String(subject._id), pendingSubjectName: subject.name }
      });
    }

    // Check if student is already enrolled in this subject
    const alreadyEnrolled =
      (student.subjects && student.subjects.some((s) => (s._id || s).toString() === subject._id.toString())) ||
      (student.enrolledSubjects && student.enrolledSubjects.some((es) => (es.subjectId?._id || es.subjectId || '').toString() === subject._id.toString())) ||
      (student.subject && student.subject.toLowerCase().split(',').map(x => x.trim()).includes(subject.name.toLowerCase().trim()));

    if (alreadyEnrolled) {
      const populatedStudent = await Student.findById(student._id)
        .populate('subjects', 'name category price description duration image');
      return res.status(200).json({
        success: true,
        message: `You are already enrolled in ${subject.name}`,
        data: {
          student: getStudentProfileData(populatedStudent)
        }
      });
    }

    const fee = typeof subject.price === 'number' && subject.price > 0 ? subject.price : 2000;
    const teacherName = subject.conductedBy?.name || 'Educo Teacher';

    const chosenClassType = reqClassType || paymentDetails?.classType || student.classType || 'Online';
    const chosenClassDay = reqClassDay || paymentDetails?.classDay || 'Saturday';
    const chosenClassTime = reqClassTime || paymentDetails?.classTime || '';
    const chosenClassLocation = reqClassLocation || paymentDetails?.classLocation || (chosenClassType === 'Online' ? 'Online Portal' : 'Main Class Room');

    // 1. Add to student.subjects
    if (!student.subjects) student.subjects = [];
    student.subjects.push(subject._id);

    // 2. Add to student.subjectPrices
    if (!student.subjectPrices) student.subjectPrices = [];
    student.subjectPrices.push({
      subjectId: subject._id,
      price: fee
    });

    // 3. Add to student.enrolledSubjects
    if (!student.enrolledSubjects) student.enrolledSubjects = [];
    student.enrolledSubjects.push({
      subjectId: subject._id,
      subjectName: subject.name,
      teacherName,
      classType: chosenClassType,
      classDay: chosenClassDay,
      classTime: chosenClassTime,
      classLocation: chosenClassLocation,
      admissionFee: 0,
      monthlyClassFee: fee,
      totalFee: fee,
      registrationDate: new Date(),
      registrationStatus: 'Active',
      paymentStatus: 'Paid',
      enrolledAt: new Date()
    });

    if (chosenClassType) student.classType = chosenClassType;
    if (chosenClassDay) student.classDay = chosenClassDay;
    if (chosenClassTime) student.classTime = chosenClassTime;

    // 4. Update comma-separated subject string
    if (student.subject && student.subject.trim()) {
      student.subject = `${student.subject.trim()}, ${subject.name}`;
    } else {
      student.subject = subject.name;
    }

    // 5. Update total fee
    student.totalFee = Math.round(((student.totalFee || 0) + fee) * 100) / 100;
    student.totalPrice = student.totalFee;

    await student.save();

    // 5b. Auto-create CourseEnrollment for any matching published Course
    try {
      const courseOr = [{ subjectId: subject._id }];
      if (subject.name) {
        const subRx = new RegExp(subject.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        courseOr.push({ title: subRx });
      }
      const matchingCourses = await Course.find({ $or: courseOr, status: { $ne: 'archived' } }).select('_id').lean();
      for (const mc of matchingCourses) {
        await CourseEnrollment.updateOne(
          { studentId: student._id, courseId: mc._id },
          { $setOnInsert: { studentId: student._id, courseId: mc._id, status: 'approved', enrolledAt: new Date() } },
          { upsert: true }
        );
      }
    } catch (ceErr) {
      console.error('Auto CourseEnrollment sync error:', ceErr.message);
    }

    // 6. Record Payment in Payment collection
    let createdPayment = null;
    try {
      const now = new Date();
      const monthName = now.toLocaleString('en-US', { month: 'long' });
      const last4 = paymentDetails?.cardNumber ? paymentDetails.cardNumber.replace(/\s+/g, '').slice(-4) : '4242';

      createdPayment = await Payment.create({
        studentId: student._id,
        studentIdNumber: student.studentId,
        subjects: [subject._id],
        totalAmount: fee,
        admissionFee: 0,
        monthlyFee: fee,
        paymentType: 'Monthly Fee',
        paymentStatus: 'Paid',
        month: monthName,
        paymentMethod: paymentDetails?.method || `Card (**** ${last4})`,
        paymentDate: now,
        createdBy: null,
        notes: `Online self-enrollment payment for ${subject.name}`
      });
      console.log(`[studentSelfEnrollSubject] Recorded Payment for student ${student.studentId} (${subject.name})`);
    } catch (payErr) {
      console.error('Error creating payment record in studentSelfEnrollSubject:', payErr);
    }

    // Sync 60% teacher commission from self-enrollment payment
    try {
      await syncTeacherCommissions();
    } catch (syncErr) {
      console.error('Error syncing teacher commissions after studentSelfEnrollSubject:', syncErr);
    }

    const populatedStudent = await Student.findById(student._id)
      .populate('subjects', 'name category price description duration image')
      .populate('subjectPrices.subjectId', 'name price');

    res.status(200).json({
      success: true,
      message: `Enrolled successfully in ${subject.name}!`,
      data: {
        student: getStudentProfileData(populatedStudent),
        payment: createdPayment
      }
    });
  } catch (error) {
    console.error('Error in studentSelfEnrollSubject:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to enroll in subject'
    });
  }
};

// @desc    Update student ID card fulfillment / delivery status
// @route   PUT /api/students/:id/id-card-status
// @access  Private (Staff)
export const updateStudentIdCardStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // e.g. 'Delivered', 'Ready for pickup'
    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const targetStatus = status || 'Delivered';
    student.idCardStatus = targetStatus;

    if (targetStatus === 'Delivered') {
      student.idCardPaymentStatus = 'Paid';
      if (!student.idCardDeliveryDetails) {
        student.idCardDeliveryDetails = {};
      }
      student.idCardDeliveryDetails.deliveryStatus = 'Delivered';
      student.idCardDeliveryDetails.deliveredAt = new Date();

      const totalAmount = (student.idCardFee || 500) + (student.idCardDeliveryFee || 150);
      const receiptNumber = student.idCardReceiptNumber || `REC-COD-${Date.now().toString().slice(-6)}`;
      student.idCardReceiptNumber = receiptNumber;

      // Check if payment already exists
      const existingPay = await Payment.findOne({
        studentId: student._id,
        $or: [
          { paymentType: 'ID card fee' },
          { purpose: 'ID card fee' },
          { receiptNumber: receiptNumber }
        ]
      });

      const currentMonth = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][new Date().getMonth()];

      if (existingPay) {
        existingPay.paymentStatus = 'Paid';
        existingPay.totalAmount = totalAmount;
        existingPay.paymentMethod = 'Cash on delivery';
        if (!existingPay.month) existingPay.month = currentMonth;
        await existingPay.save();
      } else {
        await Payment.create({
          studentId: student._id,
          studentIdNumber: student.studentId,
          subjects: student.subjects || [],
          totalAmount,
          month: currentMonth,
          admissionFee: 0,
          monthlyFee: 0,
          paymentType: 'ID card fee',
          purpose: 'ID card fee',
          paymentStatus: 'Paid',
          paymentMethod: 'Cash on delivery',
          receiptNumber,
          paymentDate: new Date(),
          createdBy: req.user?._id || null,
          notes: `Collected on delivery for ID card (${student.idCardNumber || student.studentId})`
        });
      }

      // Record as institutional income (ExtraIncome)
      await recordStudentIdCardIncome({
        student,
        amount: totalAmount,
        paymentMethod: 'Cash on delivery',
        receiptNumber: receiptNumber,
        date: new Date()
      });
    }

    await student.save();
    return res.status(200).json({
      success: true,
      message: `ID card status updated to ${targetStatus}`,
      data: student
    });
  } catch (error) {
    console.error('Error updating ID card status:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Request a student ID card (from student portal)
// @desc    Request Student ID Card (Student self-service)
// @route   POST /api/students/request-id-card
// @access  Public / Student
export const requestStudentIdCard = async (req, res) => {
  try {
    let student = null;
    let token = null;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        if (decoded?.id) {
          student = await Student.findById(decoded.id);
        }
      } catch (err) {
        // Token error, continue to check body
      }
    }

    if (!student && req.student?._id) {
      student = await Student.findById(req.student._id);
    }
    if (!student && req.body._id) {
      student = await Student.findById(req.body._id);
    }
    if (!student && req.body.studentId) {
      student = await Student.findOne({ studentId: req.body.studentId });
    }
    if (!student && req.body.email) {
      student = await Student.findOne({ email: req.body.email });
    }

    if (!student) {
      return res.status(401).json({ success: false, message: 'Student identification required to request ID card' });
    }

    const { fulfillment = 'pickup', contactNumber, city, deliveryAddress, notes } = req.body;

    student.idCardOption = 'no_card';
    student.idCardNumber = ''; // Clear previous card number when requesting a new one
    student.idCardStatus = 'Requested';
    student.idCardRequested = true;
    student.idCardRequestDate = new Date();
    student.idCardFulfillment = fulfillment;
    student.idCardRequestNotes = notes || '';

    if (fulfillment === 'cod') {
      student.idCardDeliveryDetails = {
        contactNumber: contactNumber || student.mobile || student.guardianTelephone || '',
        city: city || '',
        deliveryAddress: deliveryAddress || student.guardianAddress || '',
        deliveryStatus: 'Pending'
      };
      student.idCardPaymentStatus = 'Unpaid (COD)';
    } else {
      student.idCardPaymentStatus = 'Pending';
    }

    await student.save();

    return res.status(200).json({
      success: true,
      message: 'Student ID card requested successfully. Administration will review and issue your card.',
      data: getStudentProfileData(student)
    });
  } catch (error) {
    console.error('Error requesting student ID card:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reset student ID card status (allows applying again)
// @route   POST /api/students/reset-id-card
// @access  Public / Student
export const resetStudentIdCard = async (req, res) => {
  try {
    let student = null;
    let token = null;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        if (decoded?.id) student = await Student.findById(decoded.id);
      } catch (err) {}
    }

    if (!student && req.student?._id) student = await Student.findById(req.student._id);
    if (!student && req.body._id) student = await Student.findById(req.body._id);
    if (!student && req.body.studentId) student = await Student.findOne({ studentId: req.body.studentId });
    if (!student && req.body.email) student = await Student.findOne({ email: req.body.email });

    if (!student) {
      return res.status(401).json({ success: false, message: 'Student identification required' });
    }

    student.idCardNumber = '';
    student.idCardOption = 'no_card';
    student.idCardStatus = 'None';
    student.idCardRequested = false;
    student.idCardRequestDate = null;
    student.idCardRequestNotes = '';
    student.idCardPaymentStatus = 'Not applicable';
    student.idCardFulfillment = 'none';
    student.idCardDeliveryDetails = undefined;

    await student.save();

    return res.status(200).json({
      success: true,
      message: 'Student ID card reset successfully. You can apply again.',
      data: getStudentProfileData(student)
    });
  } catch (error) {
    console.error('Error resetting student ID card:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get live student counts per grade adjusted by active academic year
// @route   GET /api/students/grade-counts?activeYear=2026
// @access  Public / Admin
export const getGradeStudentCounts = async (req, res) => {
  try {
    const activeYear = parseInt(req.query.activeYear, 10) || new Date().getFullYear();
    const students = await Student.find({}, 'grade createdAt academicYear').lean();

    const countsByGrade = {};
    for (const s of students) {
      if (!s.grade) continue;
      const match = String(s.grade).match(/\d+/);
      if (!match) continue;
      const baseGrade = parseInt(match[0], 10);
      const regYear =
        parseInt(s.academicYear, 10) ||
        (s.createdAt ? new Date(s.createdAt).getFullYear() : activeYear);
      const effectiveGrade = baseGrade + (activeYear - regYear);
      if (effectiveGrade >= 1 && effectiveGrade <= 13) {
        const key = String(effectiveGrade);
        countsByGrade[key] = (countsByGrade[key] || 0) + 1;
      }
    }

    return res.status(200).json({
      success: true,
      activeYear,
      totalStudents: students.length,
      countsByGrade,
    });
  } catch (error) {
    console.error('Error computing grade student counts:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    List all students with KPI summary for Super Admin Student Management
// @route   GET /api/students/manage
export const getAllStudentsAdmin = async (req, res) => {
  try {
    const includePending = req.query.includePending === 'true';
    const [students, pending] = await Promise.all([
      Student.find(includePending ? {} : { registrationStatus: { $ne: 'Pending' } })
        .select('-password')
        .sort({ createdAt: -1 })
        .lean(),
      Student.countDocuments({ registrationStatus: 'Pending' }),
    ]);

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const total = students.length;
    const active = students.filter((s) => s.registrationStatus === 'Active').length;
    const inactive = students.filter((s) => s.registrationStatus === 'Inactive').length;
    const newThisMonth = students.filter(
      (s) => s.createdAt && new Date(s.createdAt) >= startOfMonth
    ).length;

    return res.status(200).json({
      success: true,
      kpis: { total, active, inactive, pending, newThisMonth },
      data: students,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a new student from Super Admin portal (with login password)
// @route   POST /api/students/manage
export const createStudentAdmin = async (req, res) => {
  try {
    const {
      firstName = '',
      lastName = '',
      contactNumber = '',
      email = '',
      birthday,
      gender = 'Other',
      whatsappNumber = '',
      school = '',
      grade = '',
      stream = '',
      medium = '',
      guardianName = '',
      guardianContact = '',
      address = '',
      city = '',
      district = '',
      selectedSubjects = [],
      password,
      cardType = 'Full Card',
      feeConcession,
      registrationStatus = 'Active',
      paymentStatus = 'Pending',
    } = req.body;

    if (!firstName.trim() || !birthday || !password) {
      return res.status(400).json({
        success: false,
        message: 'First name, birthday, and login password are required.',
      });
    }

    const studentId = await generateEdvoraStudentId();
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();

    const student = await Student.create({
      name: fullName,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      studentId,
      username: studentId.toLowerCase(),
      email: email.trim().toLowerCase(),
      birthday: new Date(birthday),
      gender,
      mobile: contactNumber.trim(),
      whatsappNumber: (whatsappNumber || contactNumber).trim(),
      school: school.trim(),
      grade: grade.trim(),
      stream: stream.trim(),
      medium: medium.trim(),
      guardianName: guardianName.trim(),
      guardianTelephone: guardianContact.trim(),
      address: address.trim(),
      city: city.trim(),
      district: district.trim(),
      subject: Array.isArray(selectedSubjects) ? selectedSubjects.join(', ') : '',
      enrolledSubjects: Array.isArray(selectedSubjects)
        ? selectedSubjects.map((sub) => ({ subjectName: sub }))
        : [],
      password,
      cardType,
      feeConcession: feeConcession || {
        cardType,
        scope: 'all',
        subjects: [],
      },
      registrationStatus,
      paymentStatus,
    });

    const created = student.toObject();
    delete created.password;

    return res.status(201).json({
      success: true,
      message: `Student ${studentId} created successfully.`,
      data: created,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update student details & Free/Half Card fee concessions
// @route   PUT /api/students/manage/:id
export const updateStudentAdmin = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id).select('+password');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const fields = [
      'firstName', 'lastName', 'email', 'gender', 'whatsappNumber',
      'school', 'grade', 'stream', 'medium', 'guardianName',
      'address', 'city', 'district', 'registrationStatus', 'paymentStatus', 'cardType'
    ];
    for (const key of fields) {
      if (req.body[key] !== undefined) {
        student[key] = req.body[key];
      }
    }
    if (req.body.firstName !== undefined || req.body.lastName !== undefined) {
      student.name = `${student.firstName || ''} ${student.lastName || ''}`.trim();
    }
    if (req.body.contactNumber !== undefined) {
      student.mobile = req.body.contactNumber;
    }
    if (req.body.guardianContact !== undefined) {
      student.guardianTelephone = req.body.guardianContact;
    }
    if (req.body.birthday) {
      student.birthday = new Date(req.body.birthday);
    }
    if (Array.isArray(req.body.selectedSubjects)) {
      student.subject = req.body.selectedSubjects.join(', ');
      student.enrolledSubjects = req.body.selectedSubjects.map((sub) => ({ subjectName: sub }));
    }
    if (req.body.feeConcession) {
      student.feeConcession = req.body.feeConcession;
      student.cardType = req.body.feeConcession.cardType || student.cardType;
    }
    if (req.body.password && req.body.password.trim()) {
      student.password = req.body.password.trim();
    }

    await student.save();
    const updated = student.toObject();
    delete updated.password;

    return res.status(200).json({
      success: true,
      message: 'Student updated successfully.',
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete student
// @route   DELETE /api/students/manage/:id
export const deleteStudentAdmin = async (req, res) => {
  try {
    const deleted = await Student.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }
    return res.status(200).json({ success: true, message: 'Student deleted.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get pending student sign-up invitations
// @route   GET /api/students/invitations
export const getStudentInvitations = async (req, res) => {
  try {
    const statusFilter = String(req.query.status || 'Pending').trim();
    const escaped = statusFilter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const query = statusFilter.toLowerCase() === 'all'
      ? {}
      : { registrationStatus: { $regex: new RegExp(`^${escaped}$`, 'i') } };
    const invitations = await Student.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    // The classes each student asked for, so staff see what approval will give access to
    const requests = await CourseEnrollment.find({
      studentId: { $in: invitations.map((s) => s._id) },
      status: { $regex: /^pending$/i },
    })
      .populate({ path: 'courseId', select: 'title teacherId', populate: { path: 'teacherId', select: 'name' } })
      .select('studentId courseId')
      .lean();
    const classesByStudent = new Map();
    requests.forEach(({ studentId, courseId: course }) => {
      if (!course) return;
      const teacher = course.teacherId?.name;
      const label = teacher ? `${course.title} (${teacher})` : course.title;
      classesByStudent.set(String(studentId), [...(classesByStudent.get(String(studentId)) || []), label]);
    });

    return res.status(200).json({
      success: true,
      data: invitations.map((s) => ({ ...s, requestedClasses: classesByStudent.get(String(s._id)) || [] })),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Accept pending student invitation, set password, activate & record admission fee in Finance
// @route   POST /api/students/invitations/:id/accept
export const acceptStudentInvitation = async (req, res) => {
  try {
    const { password, admissionFee = 0, admissionPaid = true, paymentMethod = 'Cash', notes = '' } = req.body;
    if (!password || !password.trim()) {
      return res.status(400).json({ success: false, message: 'Password is required to accept student.' });
    }

    const student = await Student.findById(req.params.id).select('+password');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Invitation not found.' });
    }

    const feeAmount = Math.max(0, Number(admissionFee) || 0);
    student.password = password.trim();
    student.username = student.email || student.studentId.toLowerCase();
    student.registrationStatus = 'Active';
    student.isRegistered = true;
    student.approvedAt = new Date();
    student.rejectedAt = null;
    student.rejectionReason = '';
    student.admissionFee = feeAmount;
    student.paymentStatus = admissionPaid ? 'Paid' : 'Pending';
    await student.save();

    // Also approve any pending course enrollment requests for this student
    const pendingEnrollments = await CourseEnrollment.find({
      studentId: student._id,
      status: { $regex: /^pending$/i },
    });
    for (const enrollment of pendingEnrollments) {
      enrollment.status = 'approved';
      enrollment.approvedBy = req.user?._id || null;
      enrollment.approvedAt = new Date();
      await enrollment.save();
      await Course.updateOne({ _id: enrollment.courseId }, { $addToSet: { enrolledStudents: student._id } });
    }

    let paymentRecord = null;
    if (admissionPaid && feeAmount > 0) {
      const receiptNumber = `ADM-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
      paymentRecord = await Payment.create({
        studentId: student._id,
        studentIdNumber: student.studentId,
        totalAmount: feeAmount,
        admissionFee: feeAmount,
        paymentType: 'Admission Fee',
        purpose: 'Student Registration Admission Fee',
        receiptNumber,
        paymentStatus: 'Paid',
        paymentMethod: paymentMethod || 'Cash',
        paymentDate: new Date(),
        cardType: student.cardType || 'Full Card',
        notes: notes || `Admission fee recorded on invitation approval for ${student.studentId}`,
      });
    }

    const result = student.toObject();
    delete result.password;

    return res.status(200).json({
      success: true,
      message: `${student.studentId} accepted and moved to Student Management.`,
      data: result,
      payment: paymentRecord,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reject pending student invitation
// @route   POST /api/students/invitations/:id/reject
export const rejectStudentInvitation = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Invitation not found.' });
    }
    const reason = String(req.body?.reason || '').trim().slice(0, 500);
    student.registrationStatus = 'Inactive';
    student.rejectedAt = new Date();
    student.rejectionReason = reason;
    await student.save();

    await CourseEnrollment.updateMany(
      { studentId: student._id, status: { $regex: /^pending$/i } },
      {
        $set: {
          status: 'rejected',
          rejectionReason: reason || 'Registration rejected',
          approvedAt: new Date(),
          approvedBy: req.user?._id || null,
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: `${student.studentId} rejected.`,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Finance Dashboard Summary (Payments + Admission Fees + Expenses)
// @route   GET /api/students/finance/summary
export const getFinanceSummary = async (req, res) => {
  try {
    const month = req.query.month || 'All';
    const paymentQuery = month === 'All' ? {} : { month };
    const expenseQuery = month === 'All' ? {} : { month };

    const [payments, expenses] = await Promise.all([
      Payment.find(paymentQuery).sort({ paymentDate: -1 }).limit(100).lean(),
      Expense.find(expenseQuery).sort({ paymentDate: -1 }).limit(100).lean(),
    ]);

    const collected = payments
      .filter((p) => p.paymentStatus === 'Paid')
      .reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
    const outstanding = payments
      .filter((p) => p.paymentStatus !== 'Paid')
      .reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
    const revenue = collected + outstanding;
    const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.price) || 0), 0);

    const methodCounts = { Cash: 0, Card: 0, 'Bank Transfer': 0, Online: 0 };
    for (const p of payments) {
      const m = p.paymentMethod === 'Bank transfer' ? 'Bank Transfer' : p.paymentMethod || 'Cash';
      methodCounts[m] = (methodCounts[m] || 0) + (Number(p.totalAmount) || 0);
    }

    const recentTransactions = [
      ...payments.slice(0, 10).map((p) => ({
        id: `pay-${p._id}`,
        date: p.paymentDate || p.createdAt,
        title: `${p.paymentType || 'Fee'} · ${p.studentIdNumber}`,
        type: 'Income',
        method: p.paymentMethod || 'Cash',
        amount: Number(p.totalAmount) || 0,
        status: p.paymentStatus || 'Paid',
        receipt: p.receiptNumber || '',
      })),
      ...expenses.slice(0, 5).map((e) => ({
        id: `exp-${e._id}`,
        date: e.paymentDate || e.createdAt,
        title: e.type || 'Expense',
        type: 'Expense',
        method: e.paymentMethod || 'Cash',
        amount: Number(e.price) || 0,
        status: e.paymentStatus || 'Paid',
        receipt: e.receiptNumber || '',
      })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);

    return res.status(200).json({
      success: true,
      kpis: { revenue, collected, outstanding, expenses: totalExpenses },
      methodBreakdown: methodCounts,
      recentTransactions,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Student Fee Management summary (Total Fee, Paid, Outstanding per student)
// @route   GET /api/students/finance/student-fees
export const getStudentFeesSummary = async (req, res) => {
  try {
    const [students, payments] = await Promise.all([
      Student.find({ registrationStatus: { $ne: 'Pending' } })
        .select('name studentId grade totalFee totalPrice admissionFee monthlyClassFee cardType feeConcession paymentStatus')
        .sort({ createdAt: -1 })
        .lean(),
      Payment.find({ paymentStatus: 'Paid' }).lean(),
    ]);

    const paidByStudent = {};
    for (const p of payments) {
      const key = String(p.studentId);
      paidByStudent[key] = (paidByStudent[key] || 0) + (Number(p.totalAmount) || 0);
    }

    const rows = students.map((s) => {
      const paid = paidByStudent[String(s._id)] || 0;
      const baseFee = Number(s.totalFee || s.totalPrice || s.monthlyClassFee || s.admissionFee || 3500);
      const cardType = s.feeConcession?.cardType || s.cardType || 'Full Card';
      const effectiveTotal =
        cardType === 'Free Card' ? 0 : cardType === 'Half Card' ? Math.round(baseFee / 2) : baseFee;
      const totalFee = Math.max(effectiveTotal, paid);
      const outstanding = Math.max(0, totalFee - paid);
      const status = outstanding === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Pending';
      return {
        _id: s._id,
        studentId: s.studentId,
        name: s.name,
        grade: s.grade || '—',
        cardType,
        totalFee,
        paid,
        outstanding,
        status,
      };
    });

    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Record a student fee payment in Finance
// @route   POST /api/students/finance/collect
export const collectStudentPayment = async (req, res) => {
  try {
    const {
      studentId,
      amount,
      paymentMethod = 'Cash',
      paymentType = 'Monthly Fee',
      month,
      reference = '',
      paymentDate,
      notes = '',
    } = req.body;
    if (!studentId || !amount || Number(amount) <= 0) {
      return res.status(400).json({ success: false, message: 'Student and valid amount are required.' });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const resolvedMonth = month || months[new Date().getMonth()];
    const receiptNumber = `PAY-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
    const payment = await Payment.create({
      studentId: student._id,
      studentIdNumber: student.studentId,
      totalAmount: Number(amount),
      monthlyFee: paymentType === 'Monthly Fee' ? Number(amount) : 0,
      admissionFee: paymentType === 'Admission Fee' ? Number(amount) : 0,
      month: resolvedMonth,
      paymentType,
      purpose: reference ? `${paymentType} · Ref: ${reference}` : `${paymentType} (${resolvedMonth})`,
      receiptNumber,
      paymentStatus: 'Paid',
      paymentMethod,
      paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
      cardType: student.feeConcession?.cardType || student.cardType || 'Full Card',
      notes,
    });

    student.paymentStatus = 'Paid';
    await student.save();

    return res.status(201).json({
      success: true,
      message: `Payment LKR ${Number(amount).toLocaleString()} recorded for ${resolvedMonth} (Receipt ${receiptNumber}).`,
      data: payment,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all recorded payments (for Payment Collection & Student Dashboard)
// @route   GET /api/students/finance/payments
export const getAllPaymentsAdmin = async (req, res) => {
  try {
    const query = {};
    if (req.query.studentIdNumber) {
      query.studentIdNumber = req.query.studentIdNumber;
    }
    const payments = await Payment.find(query)
      .populate('studentId', 'name studentId grade whatsappNumber mobile')
      .sort({ paymentDate: -1, createdAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({ success: true, data: payments });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all institute expenses
// @route   GET /api/students/finance/expenses
export const getExpensesAdmin = async (req, res) => {
  try {
    const expenses = await Expense.find({}).sort({ paymentDate: -1, createdAt: -1 }).lean();
    return res.status(200).json({ success: true, data: expenses });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a new institute expense
// @route   POST /api/students/finance/expenses
export const createExpenseAdmin = async (req, res) => {
  try {
    const { category = 'Utilities', description = '', amount, by = 'Super Admin', paymentDate, paymentMethod = 'Cash' } = req.body;
    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ success: false, message: 'Valid expense amount is required.' });
    }
    const d = paymentDate ? new Date(paymentDate) : new Date();
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const expense = await Expense.create({
      year: String(d.getFullYear()),
      month: months[d.getMonth()],
      type: category,
      price: Number(amount),
      paymentStatus: 'Paid',
      paymentMethod,
      paymentDate: d,
      payeeName: by,
      notes: description,
    });
    return res.status(201).json({ success: true, message: 'Expense recorded.', data: expense });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete an expense
// @route   DELETE /api/students/finance/expenses/:id
export const deleteExpenseAdmin = async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, message: 'Expense deleted.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== STUDENT LMS FUNCTIONS ====================

import Lesson from '../models/Lesson.js';
import Assignment from '../models/Assignment.js';
import AssignmentSubmission from '../models/AssignmentSubmission.js';
import Quiz from '../models/Quiz.js';
import QuizSubmission from '../models/QuizSubmission.js';
import LessonProgress from '../models/LessonProgress.js';

// @desc    Get enrolled courses for student
// @route   GET /api/students/courses
// @access  Private (Student)
export const getStudentCourses = async (req, res) => {
  try {
    const studentId = req.student._id;

    // Only return approved/active enrollments
    const enrollments = await CourseEnrollment.find({ 
      studentId,
      status: { $in: ['approved', 'active'] }
    })
      .populate({
        path: 'courseId',
        select: '+materials',
        populate: [
          { path: 'subjectId', select: 'name grade stream' },
          { path: 'teacherId', select: 'name' }
        ]
      })
      .sort({ enrolledAt: -1 });

    const courses = enrollments
      .filter(e => e.courseId)
      .map(e => ({
        ...e.courseId.toObject(),
        enrollmentId: e._id,
        enrollmentStatus: e.status,
        progress: e.progress,
        enrolledAt: e.enrolledAt,
        completedLessons: e.completedLessons,
        rejectionReason: e.rejectionReason || null
      }));

    const pendingEnrollments = await CourseEnrollment.find({
      studentId,
      status: { $regex: /^pending$/i }
    })
      .populate({
        path: 'courseId',
        select: 'title subjectId',
        populate: { path: 'subjectId', select: 'name' }
      })
      .lean();

    const pendingCourses = pendingEnrollments
      .filter(e => e.courseId)
      .map(e => ({
        enrollmentId: e._id,
        courseId: e.courseId._id,
        title: e.courseId.title,
        subjectId: e.courseId.subjectId?._id || e.courseId.subjectId || null,
        subjectName: e.courseId.subjectId?.name || e.courseId.title || ''
      }));

    res.status(200).json({
      success: true,
      count: courses.length,
      data: courses,
      pendingCourses
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get lessons for a course
// @route   GET /api/students/courses/:courseId/lessons
// @access  Private (Student)
export const getStudentCourseLessons = async (req, res) => {
  try {
    const { courseId } = req.params;
    const studentId = req.student._id;

    // Verify student is enrolled and enrollment is approved
    const enrollment = await CourseEnrollment.findOne({ studentId, courseId });
    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You are not enrolled in this course'
      });
    }

    if (enrollment.status !== 'approved' && enrollment.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: `Your enrollment is ${enrollment.status}. ${enrollment.status === 'pending' ? 'Please wait for admin approval.' : enrollment.status === 'rejected' ? 'Your enrollment was rejected.' : ''}`
      });
    }

    const lessons = await Lesson.find({ courseId, status: 'published' })
      .sort({ order: 1 });

    // Get progress for each lesson
    const lessonIds = lessons.map(l => l._id);
    const progressMap = new Map();
    const progressRecords = await LessonProgress.find({ studentId, lessonId: { $in: lessonIds } });
    progressRecords.forEach(p => {
      progressMap.set(String(p.lessonId), p);
    });

    // Never send video URLs/ids/keys to students. Videos are played through the
    // secure player (/api/students/videos/:lessonId/session).
    const HIDDEN_VIDEO_FIELDS = ['videoUrl', 'originalVideoUrl', 'videoProviderId', 'videoHlsUrl', 'videoDashUrl', 'drmKey'];
    const lessonsWithProgress = lessons.map(lesson => {
      const obj = lesson.toObject();
      const hasVideo = Boolean(obj.videoProviderId || obj.videoUrl || obj.originalVideoUrl);
      HIDDEN_VIDEO_FIELDS.forEach((f) => delete obj[f]);
      if (obj.videoThumbnail && /ytimg\.com|youtube\.com/.test(obj.videoThumbnail)) obj.videoThumbnail = '';
      return {
        ...obj,
        hasVideo,
        progress: progressMap.get(String(lesson._id)) || null
      };
    });

    res.status(200).json({
      success: true,
      count: lessonsWithProgress.length,
      data: lessonsWithProgress
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Mark lesson as completed
// @route   POST /api/students/lessons/:lessonId/complete
// @access  Private (Student)
export const markLessonComplete = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const studentId = req.student._id;
    const { timeSpent, videoProgress } = req.body;

    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    // Verify enrollment and check approval status
    const enrollment = await CourseEnrollment.findOne({ studentId, courseId: lesson.courseId });
    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You are not enrolled in this course'
      });
    }

    if (enrollment.status !== 'approved' && enrollment.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: `Your enrollment is ${enrollment.status}. ${enrollment.status === 'pending' ? 'Please wait for admin approval.' : enrollment.status === 'rejected' ? 'Your enrollment was rejected.' : ''}`
      });
    }

    // Create or update progress
    let progress = await LessonProgress.findOne({ studentId, lessonId });
    if (!progress) {
      progress = await LessonProgress.create({
        studentId,
        courseId: lesson.courseId,
        lessonId,
        completed: true,
        completedAt: new Date(),
        timeSpent: timeSpent || 0,
        videoProgress: videoProgress || 100,
        lastAccessedAt: new Date()
      });
    } else {
      progress.completed = true;
      progress.completedAt = new Date();
      progress.timeSpent = (progress.timeSpent || 0) + (timeSpent || 0);
      progress.videoProgress = videoProgress || 100;
      progress.lastAccessedAt = new Date();
      await progress.save();
    }

    // Update enrollment
    if (!enrollment.completedLessons.includes(lessonId)) {
      enrollment.completedLessons.push(lessonId);
    }
    const totalLessons = await Lesson.countDocuments({ courseId: lesson.courseId, status: 'published' });
    enrollment.progress = Math.round((enrollment.completedLessons.length / totalLessons) * 100);
    await enrollment.save();

    res.status(200).json({
      success: true,
      data: progress
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get student assignments
// @route   GET /api/students/assignments
// @access  Private (Student)
export const getStudentAssignments = async (req, res) => {
  try {
    const studentId = req.student._id;

    // Get enrolled course IDs
    const enrollments = await CourseEnrollment.find({ studentId, status: 'active' });
    const courseIds = enrollments.map(e => e.courseId);

    // Get assignments for these courses
    const assignments = await Assignment.find({ courseId: { $in: courseIds }, status: 'published' })
      .populate('courseId', 'title')
      .sort({ dueDate: 1 });

    // Get submission status for each assignment
    const assignmentIds = assignments.map(a => a._id);
    const submissionsMap = new Map();
    const submissions = await AssignmentSubmission.find({ studentId, assignmentId: { $in: assignmentIds } });
    submissions.forEach(s => {
      submissionsMap.set(String(s.assignmentId), s);
    });

    const assignmentsWithStatus = assignments.map(assignment => ({
      ...assignment.toObject(),
      submission: submissionsMap.get(String(assignment._id)) || null
    }));

    res.status(200).json({
      success: true,
      count: assignmentsWithStatus.length,
      data: assignmentsWithStatus
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Submit assignment
// @route   POST /api/students/assignments/:assignmentId/submit
// @access  Private (Student)
export const submitAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const studentId = req.student._id;
    const { textSubmission, attachments } = req.body;

    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      });
    }

    // Verify enrollment
    const enrollment = await CourseEnrollment.findOne({ studentId, courseId: assignment.courseId, status: 'active' });
    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You are not enrolled in this course'
      });
    }

    // Check if already submitted
    const existingSubmission = await AssignmentSubmission.findOne({ assignmentId, studentId });
    if (existingSubmission && existingSubmission.status !== 'draft') {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted this assignment'
      });
    }

    const dueDate = new Date(assignment.dueDate);
    const now = new Date();
    const isLate = now > dueDate;
    const lateDays = isLate ? Math.ceil((now - dueDate) / (1000 * 60 * 60 * 24)) : 0;

    const submission = await AssignmentSubmission.create({
      assignmentId,
      studentId,
      courseId: assignment.courseId,
      textSubmission: textSubmission || '',
      attachments: attachments || [],
      submittedAt: now,
      isLate,
      lateDays,
      status: 'submitted'
    });

    res.status(201).json({
      success: true,
      data: submission
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get student quizzes
// @route   GET /api/students/quizzes
// @access  Private (Student)
export const getStudentQuizzes = async (req, res) => {
  try {
    const studentId = req.student._id;

    // Get enrolled course IDs
    const enrollments = await CourseEnrollment.find({ studentId, status: 'active' });
    const courseIds = enrollments.map(e => e.courseId);

    // Get quizzes for these courses
    const quizzes = await Quiz.find({ courseId: { $in: courseIds }, status: 'published' })
      .populate('courseId', 'title')
      .sort({ startDate: 1 });

    // Get submission status for each quiz
    const quizIds = quizzes.map(q => q._id);
    const submissionsMap = new Map();
    const submissions = await QuizSubmission.find({ studentId, quizId: { $in: quizIds } });
    submissions.forEach(s => {
      submissionsMap.set(String(s.quizId), s);
    });

    const quizzesWithStatus = quizzes.map(quiz => ({
      ...quiz.toObject(),
      submission: submissionsMap.get(String(quiz._id)) || null
    }));

    res.status(200).json({
      success: true,
      count: quizzesWithStatus.length,
      data: quizzesWithStatus
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Submit quiz
// @route   POST /api/students/quizzes/:quizId/submit
// @access  Private (Student)
export const submitQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const studentId = req.student._id;
    const { answers, timeTaken } = req.body;

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Verify enrollment
    const enrollment = await CourseEnrollment.findOne({ studentId, courseId: quiz.courseId, status: 'active' });
    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You are not enrolled in this course'
      });
    }

    // Calculate score
    let totalMarks = 0;
    let maxMarks = 0;

    const processedAnswers = quiz.questions.map(question => {
      const answer = answers.find(a => a.questionId === question.id);
      let isCorrect = false;
      let marksObtained = 0;

      if (question.type === 'multiple_choice' && answer) {
        const correctOption = question.options.find(o => o.isCorrect);
        if (correctOption && answer.selectedOption === correctOption.id) {
          isCorrect = true;
          marksObtained = question.marks;
        }
      } else if (question.type === 'true_false' && answer) {
        const correctAnswer = question.options.find(o => o.isCorrect);
        if (correctAnswer && answer.selectedOption === correctOption.id) {
          isCorrect = true;
          marksObtained = question.marks;
        }
      }

      totalMarks += marksObtained;
      maxMarks += question.marks;

      return {
        questionId: question.id,
        selectedOption: answer?.selectedOption || '',
        isCorrect,
        marksObtained,
        maxMarks: question.marks
      };
    });

    const percentage = maxMarks > 0 ? (totalMarks / maxMarks) * 100 : 0;
    const passed = percentage >= quiz.passingScore;

    // Calculate grade
    let grade = '';
    if (percentage >= 75) grade = 'A';
    else if (percentage >= 65) grade = 'B';
    else if (percentage >= 55) grade = 'C';
    else if (percentage >= 35) grade = 'S';
    else grade = 'F';

    const submission = await QuizSubmission.create({
      quizId,
      studentId,
      courseId: quiz.courseId,
      answers: processedAnswers,
      submitTime: new Date(),
      timeTaken: timeTaken || 0,
      totalMarks,
      maxMarks,
      percentage,
      grade,
      passed,
      status: 'auto_graded'
    });

    res.status(201).json({
      success: true,
      data: submission
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get student progress overview
// @route   GET /api/students/progress
// @access  Private (Student)
export const getStudentProgress = async (req, res) => {
  try {
    const studentId = req.student._id;

    const enrollments = await CourseEnrollment.find({ studentId, status: 'active' })
      .populate('courseId')
      .sort({ enrolledAt: -1 });

    const progressData = enrollments.map(e => ({
      course: e.courseId,
      progress: e.progress,
      completedLessons: e.completedLessons.length,
      totalLessons: e.totalLessons,
      enrolledAt: e.enrolledAt
    }));

    res.status(200).json({
      success: true,
      count: progressData.length,
      data: progressData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Enroll student in a course
// @route   POST /api/students/courses/:courseId/enroll
// @access  Private (Student)
export const enrollInCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const studentId = req.student._id;

    // Check if course exists
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    if (!isClassOpenTo(course, req.student.studentMode || 'online')) {
      return res.status(403).json({
        success: false,
        message: 'This class is held at the institute and is only for Physical students.'
      });
    }

    // Check if already enrolled
    const existingEnrollment = await CourseEnrollment.findOne({ studentId, courseId });
    if (existingEnrollment) {
      return res.status(400).json({
        success: false,
        message: 'You are already enrolled in this course'
      });
    }

    // Check enrollment limit
    if (course.enrollmentLimit && course.enrolledStudents.length >= course.enrollmentLimit) {
      return res.status(400).json({
        success: false,
        message: 'Course enrollment limit reached'
      });
    }

    const isPhysical = req.student?.studentMode === 'physical';

    // Create enrollment
    const enrollment = await CourseEnrollment.create({
      studentId,
      courseId,
      enrollmentType: 'self',
      paymentRequired: !isPhysical,
      notes: isPhysical ? 'Physical student course access request (fees managed offline)' : '',
      status: isPhysical ? 'pending' : 'active',
      progress: 0,
      completedLessons: [],
      totalLessons: course.totalLessons,
      enrolledAt: new Date()
    });

    if (!isPhysical) {
      // Add student to course immediately for active enrollments
      course.enrolledStudents.push(studentId);
      await course.save();
    }

    res.status(201).json({
      success: true,
      message: isPhysical
        ? 'Course access request submitted! An Admin or Teacher will verify your physical class enrollment and grant access.'
        : 'Successfully enrolled in course',
      data: enrollment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get scheduled classes for the logged-in student (only from their teachers/subjects/courses)
// @route   GET /api/students/scheduled-classes
// @access  Private (Student)
export const getStudentScheduledClasses = async (req, res) => {
  try {
    const student = await Student.findById(req.student._id)
      .populate('subjects', 'name conductedBy')
      .lean();
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Collect teacher IDs and subject IDs/names tied to this student
    const teacherIdSet = new Set();
    const subjectIdSet = new Set();
    const subjectNameSet = new Set();
    const teacherNameSet = new Set();

    (student.subjects || []).forEach((s) => {
      if (!s) return;
      if (s._id) subjectIdSet.add(String(s._id));
      if (s.name) subjectNameSet.add(s.name.toLowerCase().trim());
      if (s.conductedBy) teacherIdSet.add(String(s.conductedBy));
    });

    (student.enrolledSubjects || []).forEach((es) => {
      if (es?.subjectId) subjectIdSet.add(String(es.subjectId));
      if (es?.subjectName) subjectNameSet.add(es.subjectName.toLowerCase().trim());
      if (es?.teacherName) teacherNameSet.add(es.teacherName.toLowerCase().trim());
    });

    String(student.subject || '')
      .split(',')
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean)
      .forEach((n) => subjectNameSet.add(n));

    String(student.teacherName || '')
      .split(',')
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean)
      .forEach((n) => teacherNameSet.add(n));

    const enrollments = await CourseEnrollment.find({
      studentId: student._id,
      status: { $in: ['approved', 'active'] },
    })
      .populate('courseId', 'teacherId subjectId title')
      .lean();

    enrollments.forEach((e) => {
      if (e.courseId?.teacherId) teacherIdSet.add(String(e.courseId.teacherId));
      if (e.courseId?.subjectId) subjectIdSet.add(String(e.courseId.subjectId));
    });

    if (teacherNameSet.size > 0) {
      const matchedTeachers = await Employee.find({
        name: { $in: Array.from(teacherNameSet).map((n) => new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')) },
      }).select('_id').lean();
      matchedTeachers.forEach((t) => teacherIdSet.add(String(t._id)));
    }

    const ClassModel = mongoose.model('Class');
    const allClasses = await ClassModel.find({
      isDeleted: { $ne: true },
      status: { $ne: 'cancelled' },
    })
      .populate('teacherId', 'name nameWeb profileImage')
      .populate('subjectId', 'name grade')
      .sort({ date: 1, startTime: 1, time: 1 })
      .lean();

    const filtered = allClasses.filter((c) => {
      const tid = c.teacherId?._id ? String(c.teacherId._id) : String(c.teacherId || '');
      const sid = c.subjectId?._id ? String(c.subjectId._id) : String(c.subjectId || '');
      const sName = String(c.subjectName || c.subjectId?.name || '').toLowerCase().trim();
      const tName = String(c.teacherId?.name || c.teacherId?.nameWeb || '').toLowerCase().trim();

      if (tid && teacherIdSet.has(tid)) return true;
      if (tName && teacherNameSet.has(tName)) return true;
      if (sid && subjectIdSet.has(sid)) return true;
      if (sName && subjectNameSet.has(sName)) return true;
      return false;
    });

    // Never expose raw onlineLink directly to students
    const safeData = filtered.map((c) => ({
      _id: c._id,
      subjectName: c.subjectName || c.subjectId?.name || 'Class',
      grade: c.grade || c.subjectId?.grade || '',
      teacherName: c.teacherId?.nameWeb || c.teacherId?.name || 'Teacher',
      date: c.date,
      time: c.startTime || c.time,
      startTime: c.startTime || c.time,
      endTime: c.endTime || '',
      classType: c.classType || 'Physical',
      location: c.location || '',
      topic: c.topic || '',
      status: c.status || 'scheduled',
      hasOnlineLink: Boolean(c.onlineLink),
    }));

    res.status(200).json({
      success: true,
      count: safeData.length,
      data: safeData,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


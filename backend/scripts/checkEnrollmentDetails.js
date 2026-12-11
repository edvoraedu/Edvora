import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const uri = process.env.MONGO_URI || process.env.MONGODB_URI;

async function checkEnrollmentDetails() {
  try {
    await mongoose.connect(uri);
    console.log('✅ Database Connected Successfully');

    const CourseEnrollment = mongoose.model('CourseEnrollment', new mongoose.Schema({}, { strict: false }), 'courseenrollments');
    const Student = mongoose.model('Student', new mongoose.Schema({}, { strict: false }), 'students');
    const Course = mongoose.model('Course', new mongoose.Schema({}, { strict: false }), 'courses');

    console.log('\n=== All Enrollments ===');
    const allEnrollments = await CourseEnrollment.find({}).lean();
    console.log(JSON.stringify(allEnrollments, null, 2));

    console.log('\n=== All Students ===');
    const allStudents = await Student.find({}).select('name studentId email registrationStatus isRegistered password').lean();
    console.log(JSON.stringify(allStudents, null, 2));

    console.log('\n=== All Courses ===');
    const allCourses = await Course.find({}).select('title status').lean();
    console.log(JSON.stringify(allCourses, null, 2));

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n✅ Database Disconnected');
  }
}

checkEnrollmentDetails();

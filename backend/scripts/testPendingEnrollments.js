import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const uri = process.env.MONGO_URI || process.env.MONGODB_URI;

async function testPendingEnrollments() {
  try {
    await mongoose.connect(uri);
    console.log('✅ Database Connected Successfully');

    const CourseEnrollment = mongoose.model('CourseEnrollment', new mongoose.Schema({}, { strict: false }), 'courseenrollments');
    const Student = mongoose.model('Student', new mongoose.Schema({}, { strict: false }), 'students');
    const Course = mongoose.model('Course', new mongoose.Schema({}, { strict: false }), 'courses');

    console.log('\n=== Checking CourseEnrollment Collection ===');
    const allEnrollments = await CourseEnrollment.find({}).lean();
    console.log(`Total enrollments: ${allEnrollments.length}`);

    const pendingEnrollments = await CourseEnrollment.find({ status: 'pending' }).lean();
    console.log(`Pending enrollments: ${pendingEnrollments.length}`);

    if (pendingEnrollments.length > 0) {
      console.log('\nPending Enrollment Details:');
      for (const enrollment of pendingEnrollments) {
        console.log(`- ID: ${enrollment._id}`);
        console.log(`  Student ID: ${enrollment.studentId}`);
        console.log(`  Course ID: ${enrollment.courseId}`);
        console.log(`  Status: ${enrollment.status}`);
        console.log(`  Created At: ${enrollment.createdAt}`);
      }
    }

    console.log('\n=== Checking Student Collection ===');
    const studentCount = await Student.countDocuments();
    console.log(`Total students: ${studentCount}`);

    console.log('\n=== Checking Course Collection ===');
    const courseCount = await Course.countDocuments();
    console.log(`Total courses: ${courseCount}`);

    const publishedCourses = await Course.find({ status: 'published' }).lean();
    console.log(`Published courses: ${publishedCourses.length}`);

    if (publishedCourses.length > 0) {
      console.log('\nPublished Course IDs:');
      publishedCourses.forEach(c => console.log(`- ${c._id}: ${c.title}`));
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n✅ Database Disconnected');
  }
}

testPendingEnrollments();

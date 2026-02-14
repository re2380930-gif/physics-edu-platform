import { PrismaClient, UserRole, EnrollmentType, QuizType, QuestionType, PaymentMethod, PaymentStatus, NotificationType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create admin user
  const adminPassword = await bcrypt.hash('Admin@123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@physicsedu.com' },
    update: {},
    create: {
      firstName: 'System',
      secondName: 'Admin',
      lastName: 'User',
      email: 'admin@physicsedu.com',
      passwordHash: adminPassword,
      role: UserRole.SUPER_ADMIN,
      emailVerified: true,
      isActive: true,
    },
  });
  console.log('✅ Admin user created:', admin.email);

  // Create teacher user
  const teacherPassword = await bcrypt.hash('Teacher@123', 12);
  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@physicsedu.com' },
    update: {},
    create: {
      firstName: 'Ahmed',
      secondName: 'Mohamed',
      lastName: 'Hassan',
      email: 'teacher@physicsedu.com',
      passwordHash: teacherPassword,
      role: UserRole.TEACHER,
      specialization: 'Physics',
      bio: 'Experienced physics teacher with 10+ years of teaching.',
      emailVerified: true,
      isActive: true,
    },
  });
  console.log('✅ Teacher user created:', teacher.email);

  // Create student user
  const studentPassword = await bcrypt.hash('Student@123', 12);
  const student = await prisma.user.upsert({
    where: { email: 'student@physicsedu.com' },
    update: {},
    create: {
      firstName: 'Omar',
      secondName: 'Khaled',
      lastName: 'Ibrahim',
      email: 'student@physicsedu.com',
      passwordHash: studentPassword,
      role: UserRole.STUDENT,
      grade: 'third_secondary',
      gender: 'male',
      governorate: 'Cairo',
      parentName: 'Khaled Ibrahim',
      parentPhone: '01001234567',
      emailVerified: true,
      isActive: true,
    },
  });
  console.log('✅ Student user created:', student.email);

  // Create sample courses
  const course1 = await prisma.course.upsert({
    where: { id: 'course-1' },
    update: {},
    create: {
      id: 'course-1',
      title: 'Physics - First Secondary Grade',
      description: 'Complete physics curriculum for first secondary grade students covering mechanics, heat, and waves.',
      shortDescription: 'Master physics fundamentals with interactive lessons and exercises.',
      price: 300,
      discountPrice: 250,
      grade: 'first_secondary',
      subject: 'Physics',
      academicYear: '2024-2025',
      durationHours: 40,
      lessonsCount: 30,
      isPublished: true,
      isFeatured: true,
      teacherId: teacher.id,
    },
  });
  console.log('✅ Course created:', course1.title);

  const course2 = await prisma.course.upsert({
    where: { id: 'course-2' },
    update: {},
    create: {
      id: 'course-2',
      title: 'Physics - Second Secondary Grade',
      description: 'Advanced physics topics including electricity, magnetism, optics, and modern physics.',
      shortDescription: 'Deep dive into advanced physics concepts with practical applications.',
      price: 400,
      grade: 'second_secondary',
      subject: 'Physics',
      academicYear: '2024-2025',
      durationHours: 50,
      lessonsCount: 40,
      isPublished: true,
      isFeatured: true,
      teacherId: teacher.id,
    },
  });
  console.log('✅ Course created:', course2.title);

  const course3 = await prisma.course.upsert({
    where: { id: 'course-3' },
    update: {},
    create: {
      id: 'course-3',
      title: 'Physics - Third Secondary Grade (Thanaweya Amma)',
      description: 'Comprehensive preparation for Thanaweya Amma physics exam with past papers and practice tests.',
      shortDescription: 'Your complete guide to acing the physics exam.',
      price: 500,
      grade: 'third_secondary',
      subject: 'Physics',
      academicYear: '2024-2025',
      durationHours: 60,
      lessonsCount: 50,
      isPublished: true,
      isFeatured: true,
      teacherId: teacher.id,
    },
  });
  console.log('✅ Course created:', course3.title);

  // Create units for course 1
  const unit1 = await prisma.unit.create({
    data: {
      courseId: course1.id,
      title: 'Unit 1: Physical Quantities and Measurement',
      description: 'Introduction to physics and measurement techniques.',
      orderIndex: 1,
      isPublished: true,
    },
  });

  const unit2 = await prisma.unit.create({
    data: {
      courseId: course1.id,
      title: 'Unit 2: Motion in a Straight Line',
      description: 'Kinematics and motion analysis.',
      orderIndex: 2,
      isPublished: true,
    },
  });

  // Create lessons for unit 1
  await prisma.lesson.createMany({
    data: [
      {
        unitId: unit1.id,
        title: 'Lesson 1: Introduction to Physics',
        description: 'What is physics and why do we study it?',
        orderIndex: 1,
        videoDuration: 900,
        isPublished: true,
        isPreview: true,
      },
      {
        unitId: unit1.id,
        title: 'Lesson 2: Physical Quantities',
        description: 'Scalars and vectors explained.',
        orderIndex: 2,
        videoDuration: 1200,
        isPublished: true,
      },
      {
        unitId: unit1.id,
        title: 'Lesson 3: Units and Measurements',
        description: 'SI units and measurement techniques.',
        orderIndex: 3,
        videoDuration: 1500,
        isPublished: true,
      },
    ],
  });

  // Create enrollment for student
  const enrollment = await prisma.enrollment.create({
    data: {
      userId: student.id,
      courseId: course1.id,
      enrollmentType: EnrollmentType.SINGLE,
      completionPercentage: 25,
      isActive: true,
    },
  });
  console.log('✅ Enrollment created');

  // Create payment for enrollment
  await prisma.payment.create({
    data: {
      userId: student.id,
      courseId: course1.id,
      amount: 250,
      currency: 'EGP',
      paymentType: 'COURSE',
      paymentMethod: PaymentMethod.FAWRY,
      status: PaymentStatus.COMPLETED,
      transactionId: 'TXN-123456',
      paidAt: new Date(),
      invoiceNumber: 'INV-001',
    },
  });
  console.log('✅ Payment created');

  // Create sample quiz
  const quiz = await prisma.quiz.create({
    data: {
      courseId: course1.id,
      title: 'Unit 1 Quiz',
      description: 'Test your understanding of physical quantities and measurement.',
      instructions: 'Answer all questions. Time limit: 30 minutes.',
      timeLimit: 30,
      passingScore: 60,
      maxAttempts: 3,
      quizType: QuizType.UNIT,
      isPublished: true,
    },
  });

  // Create questions for quiz
  await prisma.question.createMany({
    data: [
      {
        quizId: quiz.id,
        questionText: 'Which of the following is a vector quantity?',
        questionType: QuestionType.MULTIPLE_CHOICE,
        options: [
          { id: 'a', text: 'Mass', isCorrect: false },
          { id: 'b', text: 'Time', isCorrect: false },
          { id: 'c', text: 'Velocity', isCorrect: true },
          { id: 'd', text: 'Temperature', isCorrect: false },
        ],
        points: 1,
        orderIndex: 1,
        explanation: 'Velocity has both magnitude and direction, making it a vector quantity.',
      },
      {
        quizId: quiz.id,
        questionText: 'The SI unit of length is the meter.',
        questionType: QuestionType.TRUE_FALSE,
        correctAnswer: true,
        points: 1,
        orderIndex: 2,
        explanation: 'The meter (m) is the base SI unit for length.',
      },
    ],
  });
  console.log('✅ Quiz created');

  // Create notification for student
  await prisma.notification.create({
    data: {
      userId: student.id,
      title: 'Welcome to PhysicsEdu!',
      content: 'Thank you for joining. Start your learning journey today!',
      type: NotificationType.SYSTEM,
    },
  });
  console.log('✅ Notification created');

  // Update course enrollment count
  await prisma.course.update({
    where: { id: course1.id },
    data: { enrollmentCount: 1 },
  });

  console.log('✅ Database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

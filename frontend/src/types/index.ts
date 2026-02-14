// User Types
export interface User {
  id: string;
  firstName: string;
  secondName: string;
  thirdName?: string;
  lastName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN' | 'SUPER_ADMIN' | 'ASSISTANT';
  grade?: string;
  gender?: string;
  governorate?: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  firstName: string;
  secondName: string;
  thirdName?: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  grade?: string;
  gender?: string;
  governorate?: string;
  parentName?: string;
  parentPhone?: string;
  relationship?: string;
}

// Course Types
export interface Course {
  id: string;
  title: string;
  description?: string;
  shortDescription?: string;
  thumbnailUrl?: string;
  previewVideoUrl?: string;
  price: number;
  discountPrice?: number;
  grade?: string;
  subject: string;
  durationHours: number;
  lessonsCount: number;
  enrollmentCount: number;
  averageRating: number;
  totalReviews: number;
  isPublished: boolean;
  isFeatured: boolean;
  isFree: boolean;
  teacher?: Teacher;
  isEnrolled?: boolean;
  hasActiveEnrollment?: boolean;
  createdAt: string;
}

export interface Teacher {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  bio?: string;
}

export interface Unit {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  orderIndex: number;
  lessons: Lesson[];
}

export interface Lesson {
  id: string;
  unitId: string;
  title: string;
  description?: string;
  orderIndex: number;
  videoUrl?: string;
  videoDuration: number;
  transcript?: string;
  hasQuiz: boolean;
  hasExercise: boolean;
  isPreview: boolean;
  attachments: Attachment[];
}

export interface Attachment {
  id: string;
  title: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
}

// Enrollment Types
export interface Enrollment {
  id: string;
  courseId: string;
  course?: Course;
  enrollmentDate: string;
  completionPercentage: number;
  totalTimeSpent: number;
  isCompleted: boolean;
  completedAt?: string;
  certificateIssued: boolean;
  isActive: boolean;
}

// Progress Types
export interface Progress {
  id: string;
  lessonId: string;
  isCompleted: boolean;
  completedAt?: string;
  watchTime: number;
  lastPosition: number;
  notes?: string;
  bookmarks: number[];
}

// Quiz Types
export interface Quiz {
  id: string;
  title: string;
  description?: string;
  instructions?: string;
  timeLimit?: number;
  passingScore: number;
  maxAttempts: number;
  questions: Question[];
  attempts: QuizAttempt[];
  attemptsRemaining: number;
}

export interface Question {
  id: string;
  questionText: string;
  questionType: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';
  options?: QuestionOption[];
  correctAnswer?: boolean;
  points: number;
  hint?: string;
  explanation?: string;
}

export interface QuestionOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  startedAt: string;
  submittedAt?: string;
  timeSpent: number;
  totalScore: number;
  maxScore: number;
  percentage?: number;
  isPassed?: boolean;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'GRADING' | 'COMPLETED' | 'EXPIRED';
}

// Payment Types
export interface Payment {
  id: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  paidAt?: string;
  course?: Course;
  invoiceNumber?: string;
}

// Certificate Types
export interface Certificate {
  id: string;
  certificateNumber: string;
  courseName: string;
  completionDate: string;
  pdfUrl: string;
  verifyUrl: string;
}

// Notification Types
export interface Notification {
  id: string;
  title: string;
  content: string;
  type: string;
  isRead: boolean;
  createdAt: string;
  actionUrl?: string;
}

// Review Types
export interface Review {
  id: string;
  rating: number;
  title?: string;
  comment?: string;
  user?: User;
  createdAt: string;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
  errors?: any[];
}

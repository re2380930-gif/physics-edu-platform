// User Types
export interface IUser {
  id: string;
  firstName: string;
  secondName: string;
  thirdName?: string;
  lastName: string;
  unofficialName?: string;
  email: string;
  phone?: string;
  grade?: string;
  gender?: string;
  specialization?: string;
  governorate?: string;
  parentName?: string;
  parentPhone?: string;
  relationship?: string;
  avatarUrl?: string;
  bio?: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export enum UserRole {
  STUDENT = 'STUDENT',
  TEACHER = 'TEACHER',
  ADMIN = 'ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',
  ASSISTANT = 'ASSISTANT',
}

export interface ILoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface IRegisterData {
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
export interface ICourse {
  id: string;
  title: string;
  description?: string;
  shortDescription?: string;
  thumbnailUrl?: string;
  previewVideoUrl?: string;
  bannerUrl?: string;
  price: number;
  discountPrice?: number;
  discountExpiry?: Date;
  grade?: string;
  subject: string;
  semester?: string;
  academicYear?: string;
  durationHours: number;
  lessonsCount: number;
  enrollmentCount: number;
  averageRating: number;
  totalReviews: number;
  isPublished: boolean;
  isFeatured: boolean;
  isFree: boolean;
  teacherId: string;
  teacher?: IUser;
  units?: IUnit[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IUnit {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  orderIndex: number;
  isPublished: boolean;
  lessons?: ILesson[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ILesson {
  id: string;
  unitId: string;
  title: string;
  description?: string;
  orderIndex: number;
  videoUrl?: string;
  videoDuration: number;
  videoQuality?: string;
  transcript?: string;
  hasQuiz: boolean;
  hasExercise: boolean;
  isPublished: boolean;
  isPreview: boolean;
  attachments?: IAttachment[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IAttachment {
  id: string;
  lessonId: string;
  title: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  isProtected: boolean;
  downloadCount: number;
  createdAt: Date;
}

// Enrollment Types
export interface IEnrollment {
  id: string;
  userId: string;
  courseId: string;
  paymentId?: string;
  enrollmentDate: Date;
  expiryDate?: Date;
  enrollmentType: EnrollmentType;
  completionPercentage: number;
  totalTimeSpent: number;
  lastAccessed?: Date;
  isCompleted: boolean;
  completedAt?: Date;
  certificateIssued: boolean;
  certificateUrl?: string;
  isActive: boolean;
  course?: ICourse;
  createdAt: Date;
  updatedAt: Date;
}

export enum EnrollmentType {
  SINGLE = 'SINGLE',
  BUNDLE = 'BUNDLE',
  SUBSCRIPTION = 'SUBSCRIPTION',
  FREE = 'FREE',
}

// Progress Types
export interface IProgress {
  id: string;
  userId: string;
  lessonId: string;
  isCompleted: boolean;
  completedAt?: Date;
  watchTime: number;
  lastPosition: number;
  notes?: string;
  bookmarks: number[];
  lesson?: ILesson;
  createdAt: Date;
  updatedAt: Date;
}

// Quiz Types
export interface IQuiz {
  id: string;
  lessonId?: string;
  courseId?: string;
  title: string;
  description?: string;
  instructions?: string;
  timeLimit?: number;
  passingScore: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  showCorrectAnswers: boolean;
  quizType: QuizType;
  isPublished: boolean;
  questions?: IQuestion[];
  createdAt: Date;
  updatedAt: Date;
}

export enum QuizType {
  LESSON = 'LESSON',
  UNIT = 'UNIT',
  MIDTERM = 'MIDTERM',
  FINAL = 'FINAL',
  PRACTICE = 'PRACTICE',
}

export interface IQuestion {
  id: string;
  quizId: string;
  questionText: string;
  questionType: QuestionType;
  options?: IQuestionOption[];
  correctAnswer?: boolean;
  modelAnswer?: string;
  points: number;
  partialCredit: boolean;
  orderIndex: number;
  explanation?: string;
  hint?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IQuestionOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  TRUE_FALSE = 'TRUE_FALSE',
  SHORT_ANSWER = 'SHORT_ANSWER',
  ESSAY = 'ESSAY',
  MATCHING = 'MATCHING',
  FILL_IN_BLANK = 'FILL_IN_BLANK',
}

export interface IQuizAttempt {
  id: string;
  quizId: string;
  userId: string;
  startedAt: Date;
  submittedAt?: Date;
  timeSpent: number;
  totalScore: number;
  maxScore: number;
  percentage?: number;
  isPassed?: boolean;
  status: AttemptStatus;
  gradedBy?: string;
  gradedAt?: Date;
  feedback?: string;
  answers?: IAnswer[];
  quiz?: IQuiz;
  createdAt: Date;
  updatedAt: Date;
}

export enum AttemptStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  SUBMITTED = 'SUBMITTED',
  GRADING = 'GRADING',
  COMPLETED = 'COMPLETED',
  EXPIRED = 'EXPIRED',
}

export interface IAnswer {
  id: string;
  attemptId: string;
  questionId: string;
  selectedOptions?: string[];
  textAnswer?: string;
  booleanAnswer?: boolean;
  score?: number;
  maxScore: number;
  isCorrect?: boolean;
  feedback?: string;
  gradedBy?: string;
  gradedAt?: Date;
  question?: IQuestion;
  createdAt: Date;
  updatedAt: Date;
}

// Payment Types
export interface IPayment {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  courseId?: string;
  paymentType: PaymentType;
  description?: string;
  paymentMethod: PaymentMethod;
  paymentProvider?: string;
  transactionId?: string;
  status: PaymentStatus;
  paidAt?: Date;
  refundedAmount?: number;
  refundedAt?: Date;
  refundReason?: string;
  invoiceNumber?: string;
  invoiceUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum PaymentType {
  COURSE = 'COURSE',
  BUNDLE = 'BUNDLE',
  SUBSCRIPTION = 'SUBSCRIPTION',
  SERVICE = 'SERVICE',
  REFUND = 'REFUND',
}

export enum PaymentMethod {
  CREDIT_CARD = 'CREDIT_CARD',
  DEBIT_CARD = 'DEBIT_CARD',
  FAWRY = 'FAWRY',
  VODAFONE_CASH = 'VODAFONE_CASH',
  ETISALAT_CASH = 'ETISALAT_CASH',
  ORANGE_CASH = 'ORANGE_CASH',
  BANK_TRANSFER = 'BANK_TRANSFER',
  WALLET = 'WALLET',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
}

// Certificate Types
export interface ICertificate {
  id: string;
  userId: string;
  courseId: string;
  certificateNumber: string;
  templateId: string;
  studentName: string;
  courseName: string;
  completionDate: Date;
  grade?: string;
  pdfUrl: string;
  verifyUrl: string;
  isVerified: boolean;
  verifiedAt?: Date;
  verifiedBy?: string;
  qrCodeUrl?: string;
  course?: ICourse;
  createdAt: Date;
  updatedAt: Date;
}

// Review Types
export interface IReview {
  id: string;
  courseId: string;
  userId: string;
  rating: number;
  title?: string;
  comment?: string;
  isApproved: boolean;
  isReported: boolean;
  reportedReason?: string;
  helpfulCount: number;
  user?: IUser;
  createdAt: Date;
  updatedAt: Date;
}

// Message Types
export interface IMessage {
  id: string;
  senderId: string;
  receiverId: string;
  subject?: string;
  content: string;
  messageType: MessageType;
  isRead: boolean;
  readAt?: Date;
  attachments?: IMessageAttachment[];
  courseId?: string;
  lessonId?: string;
  sender?: IUser;
  receiver?: IUser;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMessageAttachment {
  name: string;
  url: string;
  type: string;
}

export enum MessageType {
  DIRECT = 'DIRECT',
  COURSE = 'COURSE',
  SUPPORT = 'SUPPORT',
  ANNOUNCEMENT = 'ANNOUNCEMENT',
}

// Notification Types
export interface INotification {
  id: string;
  userId: string;
  title: string;
  content: string;
  type: NotificationType;
  actionUrl?: string;
  actionText?: string;
  isRead: boolean;
  readAt?: Date;
  relatedId?: string;
  relatedType?: string;
  createdAt: Date;
}

export enum NotificationType {
  COURSE_UPDATE = 'COURSE_UPDATE',
  NEW_LESSON = 'NEW_LESSON',
  QUIZ_AVAILABLE = 'QUIZ_AVAILABLE',
  GRADE_PUBLISHED = 'GRADE_PUBLISHED',
  CERTIFICATE_AVAILABLE = 'CERTIFICATE_AVAILABLE',
  PAYMENT_SUCCESS = 'PAYMENT_SUCCESS',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  SUBSCRIPTION_EXPIRING = 'SUBSCRIPTION_EXPIRING',
  ANNOUNCEMENT = 'ANNOUNCEMENT',
  MESSAGE = 'MESSAGE',
  SYSTEM = 'SYSTEM',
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

// Pagination Types
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
  filter?: Record<string, any>;
}

// Analytics Types
export interface IAnalyticsOverview {
  totalUsers: number;
  totalCourses: number;
  totalEnrollments: number;
  totalRevenue: number;
  activeUsers: number;
  completionRate: number;
}

export interface IUserAnalytics {
  userId: string;
  totalTimeSpent: number;
  coursesCompleted: number;
  quizzesTaken: number;
  averageScore: number;
  lastActive: Date;
  streakDays: number;
}

// Dashboard Types
export interface IStudentDashboard {
  enrolledCourses: IEnrollment[];
  recentLessons: IProgress[];
  upcomingQuizzes: IQuiz[];
  notifications: INotification[];
  certificates: ICertificate[];
  stats: {
    totalCourses: number;
    completedCourses: number;
    totalHours: number;
    averageScore: number;
  };
}

export interface ITeacherDashboard {
  courses: ICourse[];
  totalStudents: number;
  totalRevenue: number;
  recentEnrollments: IEnrollment[];
  pendingQuizzes: IQuizAttempt[];
  messages: IMessage[];
  stats: {
    totalCourses: number;
    totalStudents: number;
    averageRating: number;
    monthlyRevenue: number;
  };
}

export interface IAdminDashboard {
  overview: IAnalyticsOverview;
  recentUsers: IUser[];
  recentPayments: IPayment[];
  pendingApprovals: {
    courses: ICourse[];
    teachers: IUser[];
    reviews: IReview[];
  };
  systemHealth: {
    serverStatus: string;
    databaseStatus: string;
    storageUsage: number;
    lastBackup: Date;
  };
}

export type UserRole = 'student' | 'admin';

export interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  registerNumber: string;
  role: UserRole;
  department?: string;
  year?: string;
  passwordHash?: string;
  authProvider: 'local' | 'firebase';
  createdAt: string;
  lastLoginAt: string;
}

export type PublicUser = Omit<UserRecord, 'passwordHash'>;

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: 'study' | 'voice';
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  mode: 'study' | 'voice';
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface PdfDefinition {
  term: string;
  definition: string;
}

export interface PdfAnalysis {
  summary: string;
  chapterHighlights: string[];
  importantConcepts: string[];
  shortNotes: string[];
  definitions: PdfDefinition[];
  revisionQuestions: string[];
}

export interface PdfDocumentRecord {
  id: string;
  userId: string;
  title: string;
  fileName: string;
  fileSize: number;
  pageCount: number;
  extractedText: string;
  textPreview: string;
  aiAnalyzed: boolean;
  aiError?: string;
  analysis?: PdfAnalysis;
  qaHistory: Array<{
    id: string;
    question: string;
    answer: string;
    timestamp: string;
  }>;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizSessionRecord {
  id: string;
  userId: string;
  subject: string;
  difficulty: 'easy' | 'medium' | 'hard';
  sourceType: 'subject' | 'pdf' | 'campus';
  sourcePdfId?: string;
  sourcePdfTitle?: string;
  questions: QuizQuestion[];
  selectedAnswers?: number[];
  score?: number;
  totalQuestions: number;
  percentage?: number;
  timeTakenSeconds?: number;
  completedAt?: string;
  createdAt: string;
}

export interface AttendanceSubjectRecord {
  id: string;
  userId: string;
  subjectCode: string;
  subjectName: string;
  attendedClasses: number;
  totalClasses: number;
  targetPercentage: number;
  dataSource: 'manual_student_entry' | 'institutional_verified';
  updatedAt: string;
}

export interface CareerAssessmentInput {
  currentSkills: string[];
  skillLevels: Record<string, 'Beginner' | 'Intermediate' | 'Advanced'>;
  interests: string[];
  targetRole: string;
  semester: string;
  projectsCompleted: string;
  resumeSummary: string;
}

export interface CareerReportData {
  readinessScore: number;
  transparencyNote: string;
  recommendedRoles: Array<{
    title: string;
    matchPercentage: number;
    whyItFits: string;
    salaryRangeIndia: string;
  }>;
  skillGapAnalysis: Array<{
    skill: string;
    currentLevel: string;
    requiredLevel: string;
    priority: 'High' | 'Medium' | 'Low';
    actionStep: string;
  }>;
  learningRoadmap: Array<{
    phase: string;
    duration: string;
    focusAreas: string[];
    milestones: string[];
  }>;
  projectSuggestions: Array<{
    title: string;
    difficulty: string;
    techStack: string[];
    impact: string;
  }>;
  internshipPrep: string[];
  resumeImprovements: string[];
}

export interface CareerReportRecord {
  id: string;
  userId: string;
  input: CareerAssessmentInput;
  report: CareerReportData;
  createdAt: string;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  message: string;
  category: 'academic' | 'exam' | 'event' | 'ai_campus';
  priority: 'normal' | 'important' | 'urgent';
  authorName: string;
  createdAt: string;
}

export interface AcademicMaterialRecord {
  id: string;
  title: string;
  subject: string;
  semester: string;
  description: string;
  contentText: string;
  authorName: string;
  createdAt: string;
}

export interface CampusQuizTemplate {
  id: string;
  title: string;
  subject: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: QuizQuestion[];
  authorName: string;
  createdAt: string;
}

export interface UsageLogRecord {
  id: string;
  userId: string;
  userName: string;
  module: 'assistant' | 'pdf' | 'quiz' | 'attendance' | 'career' | 'voice' | 'auth' | 'admin';
  action: string;
  timestamp: string;
}

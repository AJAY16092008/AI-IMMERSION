export type UserRole = 'student' | 'admin';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  registerNumber: string;
  role: UserRole;
  department?: string;
  year?: string;
  authProvider: 'local' | 'firebase';
  createdAt: string;
  lastLoginAt: string;
}

export interface SystemStatus {
  ok: boolean;
  storageMode: 'firebase' | 'local';
  firebaseEnabled: boolean;
  geminiConfigured: boolean;
  geminiModel: string;
  institution: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: 'study' | 'voice';
}

export interface ChatSummary {
  id: string;
  title: string;
  mode: 'study' | 'voice';
  messageCount: number;
  lastMessage: string;
  createdAt: string;
  updatedAt: string;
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

export interface PdfAnalysis {
  summary: string;
  chapterHighlights: string[];
  importantConcepts: string[];
  shortNotes: string[];
  definitions: Array<{ term: string; definition: string }>;
  revisionQuestions: string[];
}

export interface PdfDocument {
  id: string;
  userId: string;
  title: string;
  fileName: string;
  fileSize: number;
  pageCount: number;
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

export interface QuizSession {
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

export interface CampusQuizTemplate {
  id: string;
  title: string;
  subject: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: QuizQuestion[];
  authorName: string;
  createdAt: string;
}

export interface AttendanceMetrics {
  percentage: number;
  status: 'Safe' | 'Borderline' | 'Critical' | 'No Classes Logged';
  classesNeeded: number;
  skippableClasses: number;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  subjectCode: string;
  subjectName: string;
  attendedClasses: number;
  totalClasses: number;
  targetPercentage: number;
  dataSource: 'manual_student_entry' | 'institutional_verified';
  updatedAt: string;
  metrics: AttendanceMetrics;
}

export interface CareerReport {
  id: string;
  userId: string;
  input: {
    currentSkills: string[];
    skillLevels: Record<string, 'Beginner' | 'Intermediate' | 'Advanced'>;
    interests: string[];
    targetRole: string;
    semester: string;
    projectsCompleted: string;
    resumeSummary: string;
  };
  report: {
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
  };
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  category: 'academic' | 'exam' | 'event' | 'ai_campus';
  priority: 'normal' | 'important' | 'urgent';
  authorName: string;
  createdAt: string;
}

export interface AcademicMaterialItem {
  id: string;
  title: string;
  subject: string;
  semester: string;
  description: string;
  contentText: string;
  authorName: string;
  createdAt: string;
}

export interface UsageLogItem {
  id: string;
  userId: string;
  userName: string;
  module: string;
  action: string;
  timestamp: string;
}

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { firestoreDb } from './firebase.js';
import type {
  AcademicMaterialRecord,
  AnnouncementRecord,
  AttendanceSubjectRecord,
  CampusQuizTemplate,
  CareerReportRecord,
  ChatSession,
  PdfDocumentRecord,
  QuizSessionRecord,
  UsageLogRecord,
  UserRecord,
  UserRole,
} from '../types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'campus_db.json');

interface LocalStoreSchema {
  users: UserRecord[];
  chats: ChatSession[];
  pdfs: PdfDocumentRecord[];
  quizzes: QuizSessionRecord[];
  attendance: AttendanceSubjectRecord[];
  careerReports: CareerReportRecord[];
  announcements: AnnouncementRecord[];
  materials: AcademicMaterialRecord[];
  campusQuizzes: CampusQuizTemplate[];
  usageLogs: UsageLogRecord[];
}

const DEFAULT_STORE: LocalStoreSchema = {
  users: [],
  chats: [],
  pdfs: [],
  quizzes: [],
  attendance: [],
  careerReports: [],
  announcements: [],
  materials: [],
  campusQuizzes: [],
  usageLogs: [],
};

function ensureLocalDb(): LocalStoreSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_STORE, null, 2), 'utf8');
    return structuredClone(DEFAULT_STORE);
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalStoreSchema>;
    return {
      users: parsed.users ?? [],
      chats: parsed.chats ?? [],
      pdfs: parsed.pdfs ?? [],
      quizzes: parsed.quizzes ?? [],
      attendance: parsed.attendance ?? [],
      careerReports: parsed.careerReports ?? [],
      announcements: parsed.announcements ?? [],
      materials: parsed.materials ?? [],
      campusQuizzes: parsed.campusQuizzes ?? [],
      usageLogs: parsed.usageLogs ?? [],
    };
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

function writeLocalDb(store: LocalStoreSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

export function getStorageMode(): 'firebase' | 'local' {
  return firestoreDb ? 'firebase' : 'local';
}

export const db = {
  // ---------------- USERS ----------------
  async getUserById(id: string): Promise<UserRecord | null> {
    if (firestoreDb) {
      const doc = await firestoreDb.collection('users').doc(id).get();
      return doc.exists ? (doc.data() as UserRecord) : null;
    }
    const store = ensureLocalDb();
    return store.users.find((u) => u.id === id) ?? null;
  },

  async getUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (firestoreDb) {
      const snap = await firestoreDb.collection('users').where('email', '==', normalized).limit(1).get();
      return snap.empty ? null : (snap.docs[0].data() as UserRecord);
    }
    const store = ensureLocalDb();
    return store.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  },

  async getUserByRegisterNumber(regNo: string): Promise<UserRecord | null> {
    const normalized = regNo.trim().toUpperCase();
    if (firestoreDb) {
      const snap = await firestoreDb
        .collection('users')
        .where('registerNumber', '==', normalized)
        .limit(1)
        .get();
      return snap.empty ? null : (snap.docs[0].data() as UserRecord);
    }
    const store = ensureLocalDb();
    return store.users.find((u) => u.registerNumber.toUpperCase() === normalized) ?? null;
  },

  async createUser(user: UserRecord): Promise<UserRecord> {
    if (firestoreDb) {
      await firestoreDb.collection('users').doc(user.id).set(user);
      return user;
    }
    const store = ensureLocalDb();
    store.users.push(user);
    writeLocalDb(store);
    return user;
  },

  async updateUser(id: string, patch: Partial<UserRecord>): Promise<UserRecord | null> {
    if (firestoreDb) {
      const ref = firestoreDb.collection('users').doc(id);
      await ref.update(patch);
      const updated = await ref.get();
      return updated.exists ? (updated.data() as UserRecord) : null;
    }
    const store = ensureLocalDb();
    const idx = store.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    store.users[idx] = { ...store.users[idx], ...patch };
    writeLocalDb(store);
    return store.users[idx];
  },

  async listUsers(): Promise<UserRecord[]> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('users').orderBy('createdAt', 'desc').get();
      return snap.docs.map((d) => d.data() as UserRecord);
    }
    const store = ensureLocalDb();
    return [...store.users].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async updateUserRole(id: string, role: UserRole): Promise<UserRecord | null> {
    return this.updateUser(id, { role });
  },

  // ---------------- CHATS ----------------
  async listChats(userId: string): Promise<ChatSession[]> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('chats').where('userId', '==', userId).get();
      return snap.docs
        .map((d) => d.data() as ChatSession)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    const store = ensureLocalDb();
    return store.chats
      .filter((c) => c.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async getChat(id: string): Promise<ChatSession | null> {
    if (firestoreDb) {
      const doc = await firestoreDb.collection('chats').doc(id).get();
      return doc.exists ? (doc.data() as ChatSession) : null;
    }
    const store = ensureLocalDb();
    return store.chats.find((c) => c.id === id) ?? null;
  },

  async saveChat(chat: ChatSession): Promise<ChatSession> {
    if (firestoreDb) {
      await firestoreDb.collection('chats').doc(chat.id).set(chat);
      return chat;
    }
    const store = ensureLocalDb();
    const idx = store.chats.findIndex((c) => c.id === chat.id);
    if (idx === -1) {
      store.chats.push(chat);
    } else {
      store.chats[idx] = chat;
    }
    writeLocalDb(store);
    return chat;
  },

  async deleteChat(id: string): Promise<void> {
    if (firestoreDb) {
      await firestoreDb.collection('chats').doc(id).delete();
      return;
    }
    const store = ensureLocalDb();
    store.chats = store.chats.filter((c) => c.id !== id);
    writeLocalDb(store);
  },

  // ---------------- PDF DOCUMENTS ----------------
  async listPdfs(userId: string): Promise<PdfDocumentRecord[]> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('pdfs').where('userId', '==', userId).get();
      return snap.docs
        .map((d) => d.data() as PdfDocumentRecord)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    const store = ensureLocalDb();
    return store.pdfs
      .filter((p) => p.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getPdf(id: string): Promise<PdfDocumentRecord | null> {
    if (firestoreDb) {
      const doc = await firestoreDb.collection('pdfs').doc(id).get();
      return doc.exists ? (doc.data() as PdfDocumentRecord) : null;
    }
    const store = ensureLocalDb();
    return store.pdfs.find((p) => p.id === id) ?? null;
  },

  async savePdf(pdf: PdfDocumentRecord): Promise<PdfDocumentRecord> {
    if (firestoreDb) {
      await firestoreDb.collection('pdfs').doc(pdf.id).set(pdf);
      return pdf;
    }
    const store = ensureLocalDb();
    const idx = store.pdfs.findIndex((p) => p.id === pdf.id);
    if (idx === -1) {
      store.pdfs.push(pdf);
    } else {
      store.pdfs[idx] = pdf;
    }
    writeLocalDb(store);
    return pdf;
  },

  async deletePdf(id: string): Promise<void> {
    if (firestoreDb) {
      await firestoreDb.collection('pdfs').doc(id).delete();
      return;
    }
    const store = ensureLocalDb();
    store.pdfs = store.pdfs.filter((p) => p.id !== id);
    writeLocalDb(store);
  },

  // ---------------- QUIZZES ----------------
  async listQuizzes(userId: string): Promise<QuizSessionRecord[]> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('quizzes').where('userId', '==', userId).get();
      return snap.docs
        .map((d) => d.data() as QuizSessionRecord)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    const store = ensureLocalDb();
    return store.quizzes
      .filter((q) => q.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getQuiz(id: string): Promise<QuizSessionRecord | null> {
    if (firestoreDb) {
      const doc = await firestoreDb.collection('quizzes').doc(id).get();
      return doc.exists ? (doc.data() as QuizSessionRecord) : null;
    }
    const store = ensureLocalDb();
    return store.quizzes.find((q) => q.id === id) ?? null;
  },

  async saveQuiz(quiz: QuizSessionRecord): Promise<QuizSessionRecord> {
    if (firestoreDb) {
      await firestoreDb.collection('quizzes').doc(quiz.id).set(quiz);
      return quiz;
    }
    const store = ensureLocalDb();
    const idx = store.quizzes.findIndex((q) => q.id === quiz.id);
    if (idx === -1) {
      store.quizzes.push(quiz);
    } else {
      store.quizzes[idx] = quiz;
    }
    writeLocalDb(store);
    return quiz;
  },

  // ---------------- ATTENDANCE ----------------
  async listAttendance(userId: string): Promise<AttendanceSubjectRecord[]> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('attendance').where('userId', '==', userId).get();
      return snap.docs
        .map((d) => d.data() as AttendanceSubjectRecord)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    const store = ensureLocalDb();
    return store.attendance
      .filter((a) => a.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async getAttendanceById(id: string): Promise<AttendanceSubjectRecord | null> {
    if (firestoreDb) {
      const doc = await firestoreDb.collection('attendance').doc(id).get();
      return doc.exists ? (doc.data() as AttendanceSubjectRecord) : null;
    }
    const store = ensureLocalDb();
    return store.attendance.find((a) => a.id === id) ?? null;
  },

  async saveAttendance(record: AttendanceSubjectRecord): Promise<AttendanceSubjectRecord> {
    if (firestoreDb) {
      await firestoreDb.collection('attendance').doc(record.id).set(record);
      return record;
    }
    const store = ensureLocalDb();
    const idx = store.attendance.findIndex((a) => a.id === record.id);
    if (idx === -1) {
      store.attendance.push(record);
    } else {
      store.attendance[idx] = record;
    }
    writeLocalDb(store);
    return record;
  },

  async deleteAttendance(id: string): Promise<void> {
    if (firestoreDb) {
      await firestoreDb.collection('attendance').doc(id).delete();
      return;
    }
    const store = ensureLocalDb();
    store.attendance = store.attendance.filter((a) => a.id !== id);
    writeLocalDb(store);
  },

  // ---------------- CAREER REPORTS ----------------
  async listCareerReports(userId: string): Promise<CareerReportRecord[]> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('careerReports').where('userId', '==', userId).get();
      return snap.docs
        .map((d) => d.data() as CareerReportRecord)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    const store = ensureLocalDb();
    return store.careerReports
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async saveCareerReport(report: CareerReportRecord): Promise<CareerReportRecord> {
    if (firestoreDb) {
      await firestoreDb.collection('careerReports').doc(report.id).set(report);
      return report;
    }
    const store = ensureLocalDb();
    store.careerReports.push(report);
    writeLocalDb(store);
    return report;
  },

  // ---------------- ADMIN CONTENT & ANNOUNCEMENTS ----------------
  async listAnnouncements(): Promise<AnnouncementRecord[]> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('announcements').orderBy('createdAt', 'desc').get();
      return snap.docs.map((d) => d.data() as AnnouncementRecord);
    }
    const store = ensureLocalDb();
    return [...store.announcements].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createAnnouncement(item: AnnouncementRecord): Promise<AnnouncementRecord> {
    if (firestoreDb) {
      await firestoreDb.collection('announcements').doc(item.id).set(item);
      return item;
    }
    const store = ensureLocalDb();
    store.announcements.unshift(item);
    writeLocalDb(store);
    return item;
  },

  async deleteAnnouncement(id: string): Promise<void> {
    if (firestoreDb) {
      await firestoreDb.collection('announcements').doc(id).delete();
      return;
    }
    const store = ensureLocalDb();
    store.announcements = store.announcements.filter((a) => a.id !== id);
    writeLocalDb(store);
  },

  async listMaterials(): Promise<AcademicMaterialRecord[]> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('materials').orderBy('createdAt', 'desc').get();
      return snap.docs.map((d) => d.data() as AcademicMaterialRecord);
    }
    const store = ensureLocalDb();
    return [...store.materials].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createMaterial(item: AcademicMaterialRecord): Promise<AcademicMaterialRecord> {
    if (firestoreDb) {
      await firestoreDb.collection('materials').doc(item.id).set(item);
      return item;
    }
    const store = ensureLocalDb();
    store.materials.unshift(item);
    writeLocalDb(store);
    return item;
  },

  async deleteMaterial(id: string): Promise<void> {
    if (firestoreDb) {
      await firestoreDb.collection('materials').doc(id).delete();
      return;
    }
    const store = ensureLocalDb();
    store.materials = store.materials.filter((m) => m.id !== id);
    writeLocalDb(store);
  },

  async listCampusQuizzes(): Promise<CampusQuizTemplate[]> {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('campusQuizzes').orderBy('createdAt', 'desc').get();
      return snap.docs.map((d) => d.data() as CampusQuizTemplate);
    }
    const store = ensureLocalDb();
    return [...store.campusQuizzes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createCampusQuiz(item: CampusQuizTemplate): Promise<CampusQuizTemplate> {
    if (firestoreDb) {
      await firestoreDb.collection('campusQuizzes').doc(item.id).set(item);
      return item;
    }
    const store = ensureLocalDb();
    store.campusQuizzes.unshift(item);
    writeLocalDb(store);
    return item;
  },

  async deleteCampusQuiz(id: string): Promise<void> {
    if (firestoreDb) {
      await firestoreDb.collection('campusQuizzes').doc(id).delete();
      return;
    }
    const store = ensureLocalDb();
    store.campusQuizzes = store.campusQuizzes.filter((q) => q.id !== id);
    writeLocalDb(store);
  },

  // ---------------- USAGE LOGS & ADMIN STATS ----------------
  async addUsageLog(log: UsageLogRecord): Promise<void> {
    if (firestoreDb) {
      await firestoreDb.collection('usageLogs').doc(log.id).set(log);
      return;
    }
    const store = ensureLocalDb();
    store.usageLogs.unshift(log);
    if (store.usageLogs.length > 500) {
      store.usageLogs = store.usageLogs.slice(0, 500);
    }
    writeLocalDb(store);
  },

  async getAllStats(): Promise<{
    totalChats: number;
    totalPdfs: number;
    totalQuizzes: number;
    totalCareerReports: number;
    usageLogs: UsageLogRecord[];
  }> {
    if (firestoreDb) {
      const [chatsSnap, pdfsSnap, quizzesSnap, careerSnap, logsSnap] = await Promise.all([
        firestoreDb.collection('chats').count().get(),
        firestoreDb.collection('pdfs').count().get(),
        firestoreDb.collection('quizzes').count().get(),
        firestoreDb.collection('careerReports').count().get(),
        firestoreDb.collection('usageLogs').orderBy('timestamp', 'desc').limit(100).get(),
      ]);
      return {
        totalChats: chatsSnap.data().count,
        totalPdfs: pdfsSnap.data().count,
        totalQuizzes: quizzesSnap.data().count,
        totalCareerReports: careerSnap.data().count,
        usageLogs: logsSnap.docs.map((d) => d.data() as UsageLogRecord),
      };
    }
    const store = ensureLocalDb();
    return {
      totalChats: store.chats.length,
      totalPdfs: store.pdfs.length,
      totalQuizzes: store.quizzes.length,
      totalCareerReports: store.careerReports.length,
      usageLogs: store.usageLogs.slice(0, 100),
    };
  },
};

import React, { useCallback, useEffect, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  BookOpen,
  FileText,
  HelpCircle,
  Layers,
  ListChecks,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import type { PdfDocument } from '../types';
import { GlassCard } from '../components/GlassCard';
import { CampusLoader, EmptyState, ErrorBanner } from '../components/LoadingAndError';
import { MarkdownView } from '../components/MarkdownView';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export const PdfIntelligencePage: React.FC = () => {
  const [documents, setDocuments] = useState<PdfDocument[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<PdfDocument | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [clientPreviewInfo, setClientPreviewInfo] = useState<{ pages: number; sizeLabel: string } | null>(
    null
  );
  const [question, setQuestion] = useState('');

  const [loadingList, setLoadingList] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const loadDocs = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await apiRequest<{ documents: PdfDocument[] }>('/pdf');
      setDocuments(res.documents);
      if (res.documents.length > 0 && !selectedDoc) {
        setSelectedDoc(res.documents[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load uploaded PDFs.');
    } finally {
      setLoadingList(false);
    }
  }, [selectedDoc]);

  useEffect(() => {
    void loadDocs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFileChange = async (file: File | null) => {
    setSelectedFile(file);
    setClientPreviewInfo(null);
    setError(null);
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setError('Please select a valid .pdf document.');
      setSelectedFile(null);
      return;
    }

    try {
      const buf = await file.arrayBuffer();
      const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
      setClientPreviewInfo({
        pages: doc.numPages,
        sizeLabel: `${(file.size / 1024).toFixed(1)} KB`,
      });
      await doc.destroy();
    } catch {
      setClientPreviewInfo({
        pages: 0,
        sizeLabel: `${(file.size / 1024).toFixed(1)} KB`,
      });
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || uploading) return;

    setUploading(true);
    setError(null);
    setWarning(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      if (customTitle.trim()) {
        formData.append('title', customTitle.trim());
      }

      const res = await apiRequest<{ document: PdfDocument; aiWarning?: string }>('/pdf/upload', {
        method: 'POST',
        body: formData,
      });

      setDocuments((prev) => [res.document, ...prev]);
      setSelectedDoc(res.document);
      setSelectedFile(null);
      setCustomTitle('');
      setClientPreviewInfo(null);
      if (res.aiWarning) {
        setWarning(res.aiWarning);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleReanalyze = async (docId: string) => {
    setAnalyzing(true);
    setError(null);
    setWarning(null);
    try {
      const res = await apiRequest<{ document: PdfDocument }>(`/pdf/${docId}/analyze`, {
        method: 'POST',
      });
      setDocuments((prev) => prev.map((d) => (d.id === docId ? res.document : d)));
      setSelectedDoc(res.document);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAskPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc || !question.trim() || asking) return;
    setAsking(true);
    setError(null);
    try {
      const res = await apiRequest<{
        qa: { id: string; question: string; answer: string; timestamp: string };
      }>(`/pdf/${selectedDoc.id}/ask`, {
        method: 'POST',
        body: JSON.stringify({ question: question.trim() }),
      });

      const updated: PdfDocument = {
        ...selectedDoc,
        qaHistory: [...selectedDoc.qaHistory, res.qa],
      };
      setSelectedDoc(updated);
      setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setQuestion('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to answer PDF question.');
    } finally {
      setAsking(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/pdf/${id}`, { method: 'DELETE' });
      const remaining = documents.filter((d) => d.id !== id);
      setDocuments(remaining);
      if (selectedDoc?.id === id) {
        setSelectedDoc(remaining[0] ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header + Upload Panel */}
      <div className="grid gap-5 lg:grid-cols-12">
        <GlassCard glow tilt={false} className="p-6 lg:col-span-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 text-white">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-white">PDF Intelligence Lab</h1>
              <p className="text-xs text-slate-400">
                Upload notes, textbooks, or question banks (PDF.js + Gemini AI)
              </p>
            </div>
          </div>

          <form onSubmit={handleUpload} className="mt-5 space-y-3.5">
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Optional study title (e.g., Unit 3 - Neural Networks)"
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-xs"
            />

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-cyan-400/35 bg-cyan-500/5 p-6 text-center hover:bg-cyan-500/10 transition">
              <FileText className="h-7 w-7 text-cyan-300" />
              <span className="mt-2 text-xs font-semibold text-white">
                {selectedFile ? selectedFile.name : 'Choose a PDF file (up to 15 MB)'}
              </span>
              {clientPreviewInfo && (
                <span className="mt-1 font-mono text-[11px] text-cyan-300">
                  {clientPreviewInfo.pages > 0 ? `${clientPreviewInfo.pages} pages · ` : ''}
                  {clientPreviewInfo.sizeLabel}
                </span>
              )}
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
                className="hidden"
              />
            </label>

            <button
              type="submit"
              disabled={!selectedFile || uploading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 py-2.5 text-xs font-semibold text-white shadow-lg hover:brightness-110 disabled:opacity-40 transition"
            >
              {uploading ? (
                <>
                  <Sparkles className="h-4 w-4 animate-spin" />
                  Extracting Text & Analyzing PDF...
                </>
              ) : (
                <>
                  <UploadCloud className="h-4 w-4" />
                  Upload & Analyze PDF
                </>
              )}
            </button>
          </form>
        </GlassCard>

        {/* Uploaded Documents Library */}
        <GlassCard tilt={false} className="p-6 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white">
              Your Study Materials ({documents.length})
            </h2>
            <span className="text-xs text-slate-400">Click any document to inspect</span>
          </div>

          {loadingList ? (
            <CampusLoader compact label="Loading your PDF library..." />
          ) : documents.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="No PDFs Uploaded Yet"
              description="Upload a lecture PDF on the left to extract summaries, key concepts, short notes, definitions, and revision questions."
            />
          ) : (
            <div className="grid max-h-64 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => setSelectedDoc(doc)}
                  className={`cursor-pointer rounded-xl border p-3.5 transition ${
                    selectedDoc?.id === doc.id
                      ? 'border-cyan-400/45 bg-cyan-500/15'
                      : 'border-white/10 bg-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white">{doc.title}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                        {doc.pageCount} pages · {(doc.fileSize / 1024).toFixed(0)} KB
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDelete(doc.id);
                      }}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        doc.aiAnalyzed
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                          : 'bg-amber-500/15 text-amber-200 border border-amber-400/25'
                      }`}
                    >
                      {doc.aiAnalyzed ? 'AI Analysis Complete' : 'Text Extracted (AI Pending)'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      {warning && <ErrorBanner message={warning} onDismiss={() => setWarning(null)} />}

      {/* Selected Document Intelligence View */}
      {selectedDoc && (
        <div className="space-y-5">
          {!selectedDoc.aiAnalyzed && (
            <GlassCard tilt={false} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <h3 className="font-display text-sm font-bold text-amber-200">
                  PDF Text Extracted ({selectedDoc.pageCount} pages) — AI Analysis Pending
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  {selectedDoc.aiError ||
                    'Run AI analysis once GEMINI_API_KEY is configured on the backend.'}
                </p>
              </div>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => void handleReanalyze(selectedDoc.id)}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500/20 border border-cyan-400/40 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30 transition"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${analyzing ? 'animate-spin' : ''}`} />
                {analyzing ? 'Analyzing...' : 'Run AI Analysis'}
              </button>
            </GlassCard>
          )}

          {selectedDoc.analysis && (
            <div className="grid gap-5 lg:grid-cols-2">
              <GlassCard className="p-5">
                <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-cyan-300">
                  <BookOpen className="h-4 w-4" />
                  Executive Summary
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                  {selectedDoc.analysis.summary}
                </p>

                <div className="mt-5 mb-2 flex items-center gap-2 text-sm font-bold text-violet-300">
                  <Layers className="h-4 w-4" />
                  Chapter Highlights
                </div>
                <ul className="space-y-1.5 text-sm text-slate-300">
                  {selectedDoc.analysis.chapterHighlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </GlassCard>

              <GlassCard className="p-5">
                <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-cyan-300">
                  <Sparkles className="h-4 w-4" />
                  Important Concepts & Short Notes
                </div>
                <div className="space-y-2">
                  {selectedDoc.analysis.importantConcepts.map((c, idx) => (
                    <div key={idx} className="glass-subcard rounded-xl px-3.5 py-2 text-xs text-slate-200">
                      {c}
                    </div>
                  ))}
                </div>

                <div className="mt-4 mb-2 flex items-center gap-2 text-sm font-bold text-emerald-300">
                  <ListChecks className="h-4 w-4" />
                  Quick Exam Short Notes
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {selectedDoc.analysis.shortNotes.map((n, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                      <span>{n}</span>
                    </li>
                  ))}
                </ul>
              </GlassCard>

              <GlassCard className="p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-cyan-300">
                  <FileText className="h-4 w-4" />
                  Key Definitions
                </div>
                <div className="space-y-2.5">
                  {selectedDoc.analysis.definitions.map((def, idx) => (
                    <div key={idx} className="glass-subcard rounded-xl p-3">
                      <div className="text-xs font-bold text-white">{def.term}</div>
                      <div className="mt-1 text-xs text-slate-300">{def.definition}</div>
                    </div>
                  ))}
                </div>
              </GlassCard>

              <GlassCard className="p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-violet-300">
                  <HelpCircle className="h-4 w-4" />
                  Revision Questions
                </div>
                <ol className="space-y-2 text-xs text-slate-200">
                  {selectedDoc.analysis.revisionQuestions.map((q, idx) => (
                    <li key={idx} className="glass-subcard flex gap-2.5 rounded-xl p-3">
                      <span className="font-mono font-bold text-violet-300">Q{idx + 1}.</span>
                      <span>{q}</span>
                    </li>
                  ))}
                </ol>
              </GlassCard>
            </div>
          )}

          {/* Extracted Preview + Interactive Document Q&A */}
          <div className="grid gap-5 lg:grid-cols-12">
            <GlassCard tilt={false} className="p-5 lg:col-span-5">
              <h3 className="font-display text-sm font-bold text-white">
                Extracted PDF Text Preview
              </h3>
              <p className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl bg-black/30 p-3 font-mono text-[11px] leading-relaxed text-slate-300">
                {selectedDoc.textPreview}...
              </p>
            </GlassCard>

            <GlassCard glow tilt={false} className="flex flex-col p-5 lg:col-span-7">
              <h3 className="font-display text-sm font-bold text-white">
                Ask Questions About "{selectedDoc.title}"
              </h3>

              <div className="mt-3 max-h-64 flex-1 space-y-3 overflow-y-auto pr-1">
                {selectedDoc.qaHistory.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/10 p-4 text-xs text-slate-400">
                    Ask anything specific from this PDF—for example: "Explain the diagram/formula on
                    page 2" or "Give 3 viva questions from this chapter".
                  </p>
                ) : (
                  selectedDoc.qaHistory.map((qa) => (
                    <div key={qa.id} className="space-y-2">
                      <div className="rounded-xl bg-cyan-500/15 border border-cyan-400/25 px-3.5 py-2 text-xs font-medium text-cyan-100">
                        {qa.question}
                      </div>
                      <div className="glass-subcard rounded-xl p-3.5">
                        <MarkdownView content={qa.answer} />
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAskPdf} className="mt-3 flex gap-2 border-t border-white/10 pt-3">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask a question grounded in this PDF..."
                  className="glass-input flex-1 rounded-xl px-3.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={asking || !question.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" />
                  {asking ? 'Thinking...' : 'Ask PDF'}
                </button>
              </form>
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  );
};

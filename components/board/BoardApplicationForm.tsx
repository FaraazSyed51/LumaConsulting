"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useInView } from "framer-motion";
import {
  Send,
  CheckCircle,
  AlertCircle,
  ChevronDown,
  Upload,
  FileText,
  X,
  Loader2,
  Info,
} from "lucide-react";

const YEAR_OPTIONS = [
  { value: "freshman", label: "Freshman" },
  { value: "sophomore", label: "Sophomore" },
  { value: "junior", label: "Junior" },
  { value: "other", label: "Other" },
];

const HOURS_OPTIONS = [
  { value: "2-4", label: "2–4 hours" },
  { value: "4-6", label: "4–6 hours" },
  { value: "6-8", label: "6–8 hours" },
  { value: "8+", label: "8+ hours" },
];

const CURRENT_YEAR = new Date().getFullYear();
const GRAD_YEAR_OPTIONS = Array.from({ length: 6 }, (_, i) => {
  const year = String(CURRENT_YEAR + 2 + i);
  return { value: year, label: year };
});

const POSITION_OPTIONS = [
  { value: "president", label: "President / Co-President" },
  { value: "vice-president", label: "Vice President" },
  { value: "treasurer", label: "Treasurer" },
  { value: "outreach", label: "Outreach Chair" },
  { value: "marketing", label: "Marketing Lead" },
  { value: "events", label: "Events Lead" },
  { value: "luma-lead", label: "Luma Lead" },
  { value: "general", label: "Any position (open to placement)" },
];

const ACCEPTED_RESUME_EXTENSIONS = ".pdf,.doc,.docx";
const ACCEPTED_RESUME_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const MAX_RESUME_SIZE_BYTES = 4 * 1024 * 1024;

function isAcceptedResumeFile(file: File) {
  if (ACCEPTED_RESUME_MIME_TYPES.has(file.type)) return true;
  const ext = file.name.split(".").pop()?.toLowerCase();
  return ext === "pdf" || ext === "doc" || ext === "docx";
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Could not read resume file."));
    reader.readAsDataURL(file);
  });
}

function SimpleDropdown({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 rounded-xl border border-osu-gray-light-40 bg-white text-left focus:outline-none focus:ring-2 focus:ring-osu-scarlet shadow-sm"
      >
        <span className={value ? "text-osu-gray-dark-80 font-medium" : "text-osu-gray"}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown className={`w-5 h-5 text-osu-gray transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute z-20 w-full mt-2 py-2 bg-white rounded-xl border border-osu-gray-light-40 shadow-lg max-h-56 overflow-y-auto"
          >
            {options.map((opt) => (
              <li key={opt.value}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full px-4 py-3 text-left hover:bg-osu-gray-light-80 ${
                    value === opt.value ? "text-osu-scarlet font-medium bg-osu-gray-light-80" : "text-osu-gray-dark-60"
                  }`}
                >
                  {opt.label}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

const inputClass =
  "w-full px-4 py-3.5 rounded-xl border border-osu-gray-light-40 bg-white placeholder:text-osu-gray focus:outline-none focus:ring-2 focus:ring-osu-scarlet shadow-sm";

export default function BoardApplicationForm() {
  const ref = useRef(null);
  const submitButtonRef = useRef<HTMLButtonElement>(null);
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const [mounted, setMounted] = useState(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    universityEmail: "",
    major: "",
    year: "",
    graduatingYear: "",
    linkedin: "",
    hoursPerWeek: "",
    positionInterest: "",
    whyBoard: "",
    experience: "",
    ideas: "",
    additionalNotes: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!submitting) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [submitting]);

  const handleResumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setResumeError(null);

    if (!file) {
      setResumeFile(null);
      return;
    }

    if (!isAcceptedResumeFile(file)) {
      setResumeError("Please upload a PDF or Word document (.pdf, .doc, .docx).");
      setResumeFile(null);
      e.target.value = "";
      return;
    }

    if (file.size > MAX_RESUME_SIZE_BYTES) {
      setResumeError("Resume must be 4 MB or smaller.");
      setResumeFile(null);
      e.target.value = "";
      return;
    }

    setResumeFile(file);
  };

  const clearResume = () => {
    setResumeFile(null);
    setResumeError(null);
    if (resumeInputRef.current) resumeInputRef.current.value = "";
  };

  const scrollSubmitIntoView = () => {
    submitButtonRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.year || !formData.graduatingYear || !formData.hoursPerWeek) {
      setError("Please select your year, graduating year, and hours per week.");
      scrollSubmitIntoView();
      return;
    }

    if (!formData.positionInterest) {
      setError("Please select a position you're interested in.");
      scrollSubmitIntoView();
      return;
    }

    setSubmitting(true);
    scrollSubmitIntoView();

    try {
      let resumeBase64 = "";
      if (resumeFile) {
        resumeBase64 = await readFileAsBase64(resumeFile);
      }

      const res = await fetch("/api/board-interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          resumeFileName: resumeFile?.name ?? "",
          resumeMimeType: resumeFile?.type ?? "",
          resumeBase64,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");

      setSubmitted(true);
      scrollSubmitIntoView();
      setFormData({
        name: "",
        email: "",
        universityEmail: "",
        major: "",
        year: "",
        graduatingYear: "",
        linkedin: "",
        hoursPerWeek: "",
        positionInterest: "",
        whyBoard: "",
        experience: "",
        ideas: "",
        additionalNotes: "",
      });
      clearResume();
      setTimeout(() => setSubmitted(false), 6000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="form" className="py-24 bg-section-muted">
      {submitting &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-4 bg-white/95 backdrop-blur-sm px-6 safe-area-x"
            style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
            aria-live="polite"
            aria-busy="true"
            role="status"
          >
            <Loader2 className="w-14 h-14 text-osu-scarlet animate-spin" />
            <p className="text-osu-gray-dark-80 font-semibold text-lg text-center">
              Submitting your application…
            </p>
            <p className="text-sm text-osu-gray-dark-40 text-center">
              Please keep this page open. This may take a few seconds.
            </p>
          </div>,
          document.body
        )}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          className="text-center mb-10"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-osu-gray-dark-80 mb-4">
            Board Application
          </h2>
          <p className="text-lg text-osu-gray-dark-40 max-w-2xl mx-auto">
            Join the executive board and help lead MTC at Ohio State.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.1 }}
          className="relative bg-white rounded-2xl shadow-md border border-osu-gray-light-40 border-t-4 border-t-osu-scarlet overflow-hidden"
        >
          {submitted ? (
            <div className="text-center py-16 px-8">
              <CheckCircle className="w-20 h-20 text-osu-scarlet mx-auto mb-6" />
              <h3 className="text-3xl font-bold text-osu-gray-dark-80 mb-3">Application submitted</h3>
              <p className="text-osu-gray-dark-40">We&apos;ll review your application and get back to you soon.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="divide-y divide-osu-gray-light-40">
              {error && (
                <div className="flex items-center gap-2 p-4 m-6 mb-0 bg-osu-scarlet/5 border border-osu-scarlet/20 rounded-xl text-osu-scarlet-dark-40">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="p-6 md:p-8">
                <div className="flex items-start gap-3 p-4 bg-osu-scarlet/5 border border-osu-scarlet/20 rounded-xl mb-6">
                  <Info className="w-5 h-5 text-osu-scarlet flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-osu-gray-dark-60">
                    <p className="font-semibold text-osu-gray-dark-80 mb-1">
                      Eligibility: Spring &apos;28 graduation or later
                    </p>
                    <p>
                      Board members serve for at least one full academic year. To apply, you must be
                      graduating in <span className="font-semibold">Spring 2028 or after</span> so
                      you can complete your term.
                    </p>
                  </div>
                </div>

                <h3 className="text-lg font-bold text-osu-gray-dark-80 mb-1">Position interest</h3>
                <p className="text-sm text-osu-gray-dark-40 mb-5">
                  Select the board position you&apos;re most interested in.
                </p>
                <SimpleDropdown
                  value={formData.positionInterest}
                  onChange={(v) => setFormData({ ...formData, positionInterest: v })}
                  options={POSITION_OPTIONS}
                  placeholder="Select a position"
                />
              </div>

              <div className="p-6 md:p-8 space-y-5">
                <h3 className="text-lg font-bold text-osu-gray-dark-80">Your information</h3>
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-osu-gray-dark-60 mb-2">First & last name *</label>
                    <input required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-osu-gray-dark-60 mb-2">Email *</label>
                    <input type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-osu-gray-dark-60 mb-2">University email *</label>
                    <input type="email" required value={formData.universityEmail} onChange={(e) => setFormData({ ...formData, universityEmail: e.target.value })} className={inputClass} placeholder="name@osu.edu" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-osu-gray-dark-60 mb-2">Major *</label>
                    <input required value={formData.major} onChange={(e) => setFormData({ ...formData, major: e.target.value })} className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-osu-gray-dark-60 mb-2">Year *</label>
                    <SimpleDropdown value={formData.year} onChange={(v) => setFormData({ ...formData, year: v })} options={YEAR_OPTIONS} placeholder="Select year" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-osu-gray-dark-60 mb-2">Graduating year *</label>
                    <SimpleDropdown value={formData.graduatingYear} onChange={(v) => setFormData({ ...formData, graduatingYear: v })} options={GRAD_YEAR_OPTIONS} placeholder="Select year" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-osu-gray-dark-60 mb-2">Hours per week *</label>
                    <SimpleDropdown value={formData.hoursPerWeek} onChange={(v) => setFormData({ ...formData, hoursPerWeek: v })} options={HOURS_OPTIONS} placeholder="Select hours" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-osu-gray-dark-60 mb-2">LinkedIn</label>
                    <input type="url" value={formData.linkedin} onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })} className={inputClass} placeholder="https://linkedin.com/in/... (optional)" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-osu-gray-dark-60 mb-2">Resume (optional)</label>
                    <input
                      ref={resumeInputRef}
                      type="file"
                      accept={ACCEPTED_RESUME_EXTENSIONS}
                      onChange={handleResumeChange}
                      className="sr-only"
                      id="resume-upload"
                    />
                    {resumeFile ? (
                      <div className="flex items-center gap-3 p-4 rounded-xl border border-osu-scarlet/30 bg-osu-scarlet/5">
                        <FileText className="w-5 h-5 text-osu-scarlet flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-osu-gray-dark-80 truncate">{resumeFile.name}</p>
                          <p className="text-xs text-osu-gray-dark-40">
                            {(resumeFile.size / 1024).toFixed(0)} KB
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={clearResume}
                          className="p-2 rounded-lg hover:bg-white text-osu-gray-dark-40 hover:text-osu-scarlet transition-colors"
                          aria-label="Remove resume"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label
                        htmlFor="resume-upload"
                        className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-osu-gray-light-40 bg-white cursor-pointer hover:border-osu-scarlet/40 hover:bg-osu-scarlet/5 transition-colors"
                      >
                        <Upload className="w-8 h-8 text-osu-scarlet" />
                        <span className="text-sm font-semibold text-osu-gray-dark-80">Upload resume</span>
                        <span className="text-xs text-osu-gray-dark-40 text-center">
                          PDF or Word (.doc, .docx) · max 4 MB
                        </span>
                      </label>
                    )}
                    {resumeError && (
                      <p className="text-xs text-osu-scarlet mt-1.5">{resumeError}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-osu-gray-dark-60 mb-2">
                    Why do you want to join the MTC board? *
                  </label>
                  <textarea required rows={4} value={formData.whyBoard} onChange={(e) => setFormData({ ...formData, whyBoard: e.target.value })} className={`${inputClass} resize-none`} placeholder="Tell us why you're interested in leading MTC at Ohio State." />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-osu-gray-dark-60 mb-2">Relevant experience & leadership roles *</label>
                  <textarea required rows={4} value={formData.experience} onChange={(e) => setFormData({ ...formData, experience: e.target.value })} className={`${inputClass} resize-none`} placeholder="Share any leadership experience, relevant skills, or activities." />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-osu-gray-dark-60 mb-2">Ideas for MTC</label>
                  <textarea rows={3} value={formData.ideas} onChange={(e) => setFormData({ ...formData, ideas: e.target.value })} className={`${inputClass} resize-none`} placeholder="Any ideas or initiatives you'd like to bring to MTC? (optional)" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-osu-gray-dark-60 mb-2">Anything else?</label>
                  <textarea rows={2} value={formData.additionalNotes} onChange={(e) => setFormData({ ...formData, additionalNotes: e.target.value })} className={`${inputClass} resize-none`} />
                </div>
              </div>

              <div className="p-6 md:p-8 pt-0 space-y-4">
                <p className="text-xs text-osu-gray-dark-40 text-center leading-relaxed">
                  By submitting, you agree we may contact you about this application and future MTC
                  opportunities.
                </p>
                <button
                  ref={submitButtonRef}
                  type="submit"
                  disabled={
                    submitting ||
                    !formData.year ||
                    !formData.graduatingYear ||
                    !formData.hoursPerWeek ||
                    !formData.positionInterest
                  }
                  className="w-full px-8 py-4 bg-osu-scarlet text-white rounded-lg font-semibold text-lg shadow-lg hover:bg-osu-scarlet-dark-40 transition-all flex items-center justify-center gap-2 disabled:opacity-60 min-h-[56px]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Submitting…
                    </>
                  ) : (
                    <>
                      Submit application
                      <Send className="w-5 h-5" />
                    </>
                  )}
                </button>
                <p className="text-xs text-osu-gray-dark-40 text-center mt-3">
                  Questions? Email{" "}
                  <a href="mailto:ohiostatemtc@gmail.com" className="text-osu-scarlet hover:underline">
                    ohiostatemtc@gmail.com
                  </a>
                </p>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </section>
  );
}

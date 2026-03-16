"use client";
/**
 * Lesson detail page - spring transitions, interactive diagrams, keyboard nav
 */
import { useEffect, useState, useRef, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeftIcon, ChevronRightIcon,
  CheckCircleIcon, XCircleIcon,
  BoltIcon, LightBulbIcon,
  CurrencyDollarIcon, TrophyIcon,
} from "@heroicons/react/24/solid";
import useAuthStore   from "@/store/authStore";
import useLessonStore from "@/store/lessonStore";
import Navbar         from "@/components/Navbar";
import AuthGuard      from "@/components/AuthGuard";
import { getDiagram } from "@/components/LessonDiagrams";
import { snappy, bouncy } from "@/lib/animations";

// Domain accent colours
const DOMAIN_COLORS = {
  hardware: "#f97316", software: "#22d3ee", ethics: "#a855f7",
  connectivity: "#14b8a6", hmi: "#f472b6", operations: "#60a5fa",
};

const SLIDE_T = { type: "spring", stiffness: 380, damping: 30, mass: 0.9 };

// ── Markdown renderer ─────────────────────────────────────────────────────────
function md(text = "") {
  const tableRx = /(\|.+\|\n)([\|\- :]+\|\n)((?:\|.+\|\n?)*)/gm;
  let r = text.replace(tableRx, (_, h, _s, b) => {
    const ths = h.trim().split("|").filter(Boolean)
      .map(c => `<th class="px-3 py-2 text-left font-semibold text-white/80">${c.trim()}</th>`).join("");
    const trs = b.trim().split("\n").filter(Boolean).map(row => {
      const tds = row.split("|").filter(Boolean)
        .map(c => `<td class="px-3 py-2 text-white/70">${c.trim()}</td>`).join("");
      return `<tr class="border-t border-white/10">${tds}</tr>`;
    }).join("");
    return `<div class="overflow-x-auto my-4"><table class="w-full text-sm border border-white/10 rounded-lg overflow-hidden"><thead><tr class="bg-white/5">${ths}</tr></thead><tbody>${trs}</tbody></table></div>`;
  });
  return r
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g,     "<em>$1</em>")
    .replace(/^### (.+)/gm,    "<h3 class='text-lg font-bold mt-4 mb-1'>$1</h3>")
    .replace(/^## (.+)/gm,     "<h2 class='text-xl font-bold mt-5 mb-2'>$1</h2>")
    .replace(/^- (.+)/gm,      "<li class='ml-4 list-disc leading-relaxed'>$1</li>")
    .replace(/(<li[\s\S]*?<\/li>)/g, "<ul class='space-y-1 my-3'>$1</ul>")
    .replace(/\n\n/g, "</p><p class='mb-3 leading-relaxed'>")
    .replace(/\n/g, "<br/>");
}

// ── Curriculum builder ────────────────────────────────────────────────────────
function buildCurriculum(steps = [], questions = []) {
  if (!questions.length) return steps.map(s => ({ type: "step", data: s }));
  const items = [], spacing = steps.length / questions.length;
  let nextAt = spacing, qIdx = 0;
  steps.forEach((step, sIdx) => {
    items.push({ type: "step", data: step });
    if (qIdx < questions.length && sIdx + 1 >= nextAt) {
      items.push({ type: "question", data: questions[qIdx++] });
      nextAt += spacing;
    }
  });
  while (qIdx < questions.length) items.push({ type: "question", data: questions[qIdx++] });
  return items;
}

// ── Progress bar ──────────────────────────────────────────────────────────────
function LessonProgress({ value, max, domain }) {
  const pct = Math.round((value / max) * 100);
  const color = DOMAIN_COLORS[domain] ?? "#6366f1";
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs text-white/35">
        <span>{value} / {max}</span>
        <span className="font-semibold" style={{ color }}>{pct}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
        <motion.div
          className="h-full rounded-full" style={{ background: color }}
          initial={{ width: 0 }} animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 200, damping: 26 }}
        />
      </div>
    </div>
  );
}

// ── Content card ──────────────────────────────────────────────────────────────
function ContentCard({ step, stepNum, totalSteps, lessonSlug, domain, onContinue }) {
  const DiagramCmp = getDiagram(lessonSlug, stepNum);
  const color = DOMAIN_COLORS[domain] ?? "#6366f1";

  useEffect(() => {
    const fn = e => {
      if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); onContinue(); }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onContinue]);

  return (
    <div className="space-y-5">
      {/* Step badge */}
      <span
        className="text-xs font-bold px-2.5 py-1 rounded-full border inline-block"
        style={{ borderColor: color + "40", color, background: color + "10" }}
      >
        Step {stepNum} of {totalSteps}
      </span>

      {/* Content card */}
      <div
        className="rounded-2xl border border-white/[0.07] bg-av-surface overflow-hidden"
        style={{ boxShadow: `0 0 40px ${color}08, inset 0 1px 0 rgba(255,255,255,0.04)` }}
      >
        <div className="h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${color}, ${color}00 80%)` }} />
        <div className="p-6 space-y-4">
          {step.title && (
            <h2 className="text-2xl font-bold text-white tracking-tight leading-snug">{step.title}</h2>
          )}
          {step.media_url && step.step_type === "image" && (
            <img src={step.media_url} alt={step.title}
              className="rounded-xl border border-white/10 max-h-72 object-contain w-full" />
          )}
          <div
            className="prose prose-invert max-w-none text-white/75 leading-relaxed text-[15px]"
            dangerouslySetInnerHTML={{ __html: `<p class="mb-3 leading-relaxed">${md(step.content)}</p>` }}
          />
        </div>
      </div>

      {/* Interactive diagram (if any) */}
      {DiagramCmp && (
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 28, delay: 0.2 }}
        >
          <DiagramCmp />
        </motion.div>
      )}

      {/* Continue */}
      <motion.button
        onClick={onContinue}
        className="w-full py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2"
        style={{ background: color, color: "#000" }}
        whileHover={{ scale: 1.02, boxShadow: `0 0 28px ${color}70` }}
        whileTap={{ scale: 0.97 }}
        transition={snappy}
      >
        Continue <ChevronRightIcon className="w-4 h-4" />
      </motion.button>
      <p className="text-center text-[10px] text-white/20">Press Space or Enter to continue</p>
    </div>
  );
}

// ── Question card ─────────────────────────────────────────────────────────────
function QuestionCard({ question, qNum, totalQ, domain, onContinue, onAnswer }) {
  const [selected,  setSelected]  = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const isMulti   = question.question_type === "multi_select";
  const correct   = question.correct_answers ?? [];
  const color     = DOMAIN_COLORS[domain] ?? "#6366f1";

  const isCorrect = submitted && (
    isMulti
      ? correct.length === selected.length && selected.every(id => correct.includes(id))
      : selected.length === 1 && correct.includes(selected[0])
  );

  useEffect(() => {
    const fn = e => {
      if (e.code !== "Enter" && e.code !== "Space") return;
      e.preventDefault();
      if (!submitted && selected.length) handleCheck();
      else if (submitted) onContinue();
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [submitted, selected, onContinue]);

  function handleToggle(id) {
    if (submitted) return;
    setSelected(p => isMulti ? (p.includes(id) ? p.filter(x => x !== id) : [...p, id]) : [id]);
  }
  function handleCheck() {
    if (!selected.length) return;
    setSubmitted(true);
    onAnswer(question.id, selected);
  }

  function optStyle(id) {
    if (!submitted) return selected.includes(id)
      ? "border-av-primary bg-av-primary/15 text-white"
      : "border-white/10 bg-white/[0.04] text-white/70 hover:border-white/25 hover:bg-white/[0.07]";
    const right = correct.includes(id), picked = selected.includes(id);
    if (right) return "border-emerald-400/60 bg-emerald-400/10 text-white";
    if (picked && !right) return "border-red-400/60 bg-red-400/10 text-white";
    return "border-white/[0.05] opacity-40";
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-bold px-2.5 py-1 rounded-full border"
          style={{ borderColor: color + "40", color, background: color + "10" }}>
          Question {qNum} of {totalQ}
        </span>
        {isMulti && (
          <span className="text-xs text-white/35 bg-white/[0.04] px-2 py-1 rounded-full border border-white/[0.07]">
            Select all that apply
          </span>
        )}
      </div>

      <div className="rounded-2xl border border-white/[0.07] bg-av-surface overflow-hidden">
        <div className="h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${color}, ${color}00 80%)` }} />
        <div className="p-5 space-y-4">
          <p className="text-base font-semibold leading-snug text-white">{question.question_text}</p>
          <div className="space-y-2.5">
            {question.options.map(opt => {
              const right = submitted && correct.includes(opt.id);
              const picked = selected.includes(opt.id);
              const wrong = submitted && picked && !right;
              return (
                <motion.button
                  key={opt.id}
                  onClick={() => handleToggle(opt.id)}
                  disabled={submitted}
                  className={`w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors text-sm ${optStyle(opt.id)}`}
                  whileHover={!submitted ? { x: 2 } : {}}
                  whileTap={!submitted ? { scale: 0.99 } : {}}
                  transition={snappy}
                >
                  <span className={`w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center
                    ${!submitted && picked  ? "border-av-primary bg-av-primary" : ""}
                    ${right                 ? "border-emerald-400 bg-emerald-400" : ""}
                    ${wrong                 ? "border-red-400 bg-red-400" : ""}
                    ${!submitted && !picked ? "border-white/25" : ""}`}>
                    {right  && <CheckCircleIcon className="w-3 h-3 text-white" />}
                    {wrong  && <XCircleIcon     className="w-3 h-3 text-white" />}
                    {!submitted && picked && <span className="w-2 h-2 rounded-full bg-white" />}
                  </span>
                  <span className="leading-snug">{opt.text}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {submitted && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={bouncy}
            className={`rounded-2xl px-5 py-4 border ${isCorrect
              ? "border-emerald-400/35 bg-emerald-400/[0.08]"
              : "border-red-400/30 bg-red-400/[0.07]"}`}
          >
            <div className="flex items-center gap-2 font-bold mb-1.5 text-sm">
              {isCorrect
                ? <><CheckCircleIcon className="w-5 h-5 text-emerald-400" /><span className="text-emerald-400">Correct!</span></>
                : <><XCircleIcon     className="w-5 h-5 text-red-400"    /><span className="text-red-400">Not quite</span></>}
            </div>
            {question.explanation && (
              <p className="text-sm text-white/65 leading-relaxed">
                <LightBulbIcon className="w-4 h-4 inline text-amber-400 mr-1" />
                {question.explanation}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {!submitted ? (
        <motion.button
          onClick={handleCheck}
          disabled={!selected.length}
          className="w-full py-3.5 rounded-2xl font-bold text-sm disabled:opacity-35 disabled:cursor-not-allowed"
          style={{ background: color, color: "#000" }}
          whileHover={selected.length ? { scale: 1.02, boxShadow: `0 0 28px ${color}70` } : {}}
          whileTap={selected.length ? { scale: 0.97 } : {}}
          transition={snappy}
        >
          Check answer
        </motion.button>
      ) : (
        <motion.button
          onClick={onContinue}
          className={`w-full py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2
            ${isCorrect ? "text-black" : "border border-white/15 text-white/70 bg-white/[0.04]"}`}
          style={isCorrect ? { background: "#10b981" } : {}}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          transition={snappy}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          Continue <ChevronRightIcon className="w-4 h-4" />
        </motion.button>
      )}
    </div>
  );
}

// ── Result panel ──────────────────────────────────────────────────────────────
function ResultPanel({ result, lesson, onRetry }) {
  const { score, passed, breakdown = [], gamification } = result;
  const color = DOMAIN_COLORS[lesson?.domain] ?? "#6366f1";

  const pills = [
    { icon: <BoltIcon className="w-4 h-4" />, value: `+${gamification?.xpGained ?? 0} XP`, color: "#f59e0b" },
    ...(gamification?.tokensGained > 0
      ? [{ icon: <CurrencyDollarIcon className="w-4 h-4" />, value: `+${gamification.tokensGained}`, color: "#10b981" }]
      : []),
    ...(gamification?.newBadges?.map(b => ({
      icon: <TrophyIcon className="w-4 h-4" />, value: b.name, color: "#f59e0b",
    })) ?? []),
  ];

  return (
    <motion.div className="space-y-4" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={bouncy}>
      {/* Hero */}
      <div className={`rounded-2xl border overflow-hidden ${passed
        ? "border-emerald-400/30 bg-emerald-400/[0.05]"
        : "border-red-400/25 bg-red-400/[0.04]"}`}>
        <div className="p-7 text-center space-y-4">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={bouncy}>
            {passed
              ? <CheckCircleIcon className="w-16 h-16 text-emerald-400 mx-auto" />
              : <span className="text-5xl block">&#128557;</span>}
          </motion.div>
          <div>
            <h2 className="text-2xl font-bold">{passed ? "Lesson Complete!" : "Not quite there"}</h2>
            <p className="text-white/50 mt-1 text-sm">
              You scored <span className="font-bold text-white text-lg">{score}%</span>
              {!passed && <span className="text-white/40"> — need 70% to pass</span>}
            </p>
          </div>
          {passed && (
            <motion.div
              className="flex justify-center gap-3 flex-wrap"
              variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.1, delayChildren: 0.3 } } }}
              initial="hidden" animate="visible"
            >
              {pills.map((p, i) => (
                <motion.span key={i}
                  className="flex items-center gap-1.5 font-bold text-sm px-3 py-1.5 rounded-full border"
                  style={{ color: p.color, borderColor: p.color + "40", background: p.color + "15" }}
                  variants={{ hidden: { opacity: 0, y: 12, scale: 0.85 }, visible: { opacity: 1, y: 0, scale: 1, transition: bouncy } }}>
                  {p.icon} {p.value}
                </motion.span>
              ))}
            </motion.div>
          )}
        </div>
      </div>

      {/* Breakdown */}
      <div className="rounded-2xl border border-white/[0.07] bg-av-surface overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.06]">
          <h3 className="font-bold text-sm">Question breakdown</h3>
        </div>
        <div className="divide-y divide-white/[0.05]">
          {breakdown.map((item, i) => (
            <div key={item.questionId}
              className={`flex items-center justify-between px-5 py-3 text-sm ${item.isCorrect ? "text-emerald-400" : "text-red-400"}`}>
              <span className="flex items-center gap-2">
                {item.isCorrect ? <CheckCircleIcon className="w-4 h-4" /> : <XCircleIcon className="w-4 h-4" />}
                Question {i + 1}
              </span>
              <span className="text-white/40 font-mono text-xs">{item.earnedPoints}/{item.maxPoints} pts</span>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        {!passed && (
          <motion.button onClick={onRetry}
            className="flex-1 py-3.5 rounded-2xl font-bold text-sm border border-white/15 text-white/70 hover:text-white transition-colors"
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} transition={snappy}>
            Try again
          </motion.button>
        )}
        <motion.div className="flex-1" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} transition={snappy}>
          <Link href="/lessons"
            className="block w-full py-3.5 rounded-2xl font-bold text-sm text-center text-black"
            style={{ background: color }}>
            {passed ? "Continue learning" : "Back to lessons"}
          </Link>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────
function LessonDetailPageInner() {
  const { id }   = useParams();
  const { user } = useAuthStore();
  const {
    activeLesson, isLoading, error,
    fetchLesson, saveProgress, quizResult,
    setAnswer, submitQuiz, resetQuiz,
  } = useLessonStore();

  const [curIdx,     setCurIdx]     = useState(0);
  const [mode,       setMode]       = useState("lesson");
  const [submitting, setSubmitting] = useState(false);
  const [curriculum, setCurriculum] = useState([]);
  const [dir,        setDir]        = useState(1);
  const startTime = useRef(Date.now());

  useEffect(() => {
    if (activeLesson)
      setCurriculum(buildCurriculum(activeLesson.steps ?? [], activeLesson.questions ?? []));
  }, [activeLesson]);

  useEffect(() => {
    fetchLesson(id);
    resetQuiz();
    setCurIdx(0);
    setMode("lesson");
    startTime.current = Date.now();
  }, [id, user]);

  useEffect(() => {
    if (!activeLesson || !curriculum.length) return;
    const saved = activeLesson.current_step ?? 0;
    if (saved > 0) {
      let n = 0;
      for (let i = 0; i < curriculum.length; i++) {
        if (curriculum[i].type === "step") {
          if (n === saved) { setCurIdx(i); break; }
          n++;
        }
      }
    }
  }, [curriculum]);

  const handleAnswer = useCallback((qid, opts) => setAnswer(qid, opts), [setAnswer]);

  async function handleContinue(item) {
    setDir(1);
    if (curIdx < curriculum.length - 1) {
      setCurIdx(curIdx + 1);
      if (item.type === "step") {
        const si = curriculum.slice(0, curIdx + 1).filter(c => c.type === "step").length;
        saveProgress(activeLesson.id, si);
      }
    } else {
      setSubmitting(true);
      try {
        const secs = Math.round((Date.now() - startTime.current) / 1000);
        const data = await submitQuiz(activeLesson.id, secs);
        setMode("result");
        if (data.passed) toast.success(`Lesson complete! +${data.gamification?.xpGained ?? 0} XP`);
        else toast.error(`Score: ${data.score}% — need 70% to pass.`);
      } catch (err) {
        toast.error(err.response?.data?.error ?? "Submission failed");
      } finally {
        setSubmitting(false);
      }
    }
  }

  // ── Loading skeleton ────────────────────────────────────────────────────────
  if (isLoading || (activeLesson && !curriculum.length)) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-8 space-y-5">
          <div className="h-4 rounded-full bg-white/[0.06] w-32 animate-pulse" />
          <div className="h-7 rounded-full bg-white/[0.06] w-2/3 animate-pulse" />
          <div className="h-1.5 rounded-full bg-white/[0.06] animate-pulse" />
          <div className="rounded-2xl border border-white/[0.06] bg-av-surface p-6 space-y-4">
            <div className="h-5 rounded-full bg-white/[0.06] w-1/2 animate-pulse" />
            {[80, 95, 70, 85, 60].map((w, i) => (
              <div key={i} className="h-3 rounded-full bg-white/[0.04] animate-pulse" style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !activeLesson) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <p className="text-white/60 mb-4">{error ?? "Lesson not found."}</p>
          <Link href="/lessons" className="btn-primary">Back to Lessons</Link>
        </div>
      </div>
    );
  }

  const totalItems = curriculum.length;
  const qItems     = curriculum.filter(c => c.type === "question");
  let qSeen = 0;
  for (let i = 0; i <= curIdx; i++) { if (curriculum[i]?.type === "question") qSeen++; }

  const stepNum    = curriculum.slice(0, curIdx + 1).filter(c => c.type === "step").length;
  const totalSteps = curriculum.filter(c => c.type === "step").length;
  const item  = curriculum[curIdx];
  const color = DOMAIN_COLORS[activeLesson.domain] ?? "#6366f1";

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">

        {/* Header */}
        <div className="space-y-3">
          <Link href="/lessons"
            className="inline-flex items-center gap-1.5 text-xs text-white/40 hover:text-white/70 transition-colors">
            <ChevronLeftIcon className="w-3.5 h-3.5" /> Back to lessons
          </Link>
          <div>
            <h1 className="text-xl font-bold leading-snug">{activeLesson.title}</h1>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full border capitalize"
                style={{ borderColor: color + "40", color, background: color + "12" }}>
                {activeLesson.domain}
              </span>
              <span className="text-xs text-white/30 capitalize">{activeLesson.difficulty}</span>
              <span className="flex items-center gap-0.5 text-xs text-amber-400 font-semibold">
                <BoltIcon className="w-3 h-3" />+{activeLesson.xp_reward} XP
              </span>
            </div>
          </div>
        </div>

        {/* Progress */}
        {mode === "lesson" && (
          <LessonProgress value={curIdx + 1} max={totalItems} domain={activeLesson.domain} />
        )}

        {/* Lesson flow */}
        {mode === "lesson" && item && !submitting && (
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div
              key={curIdx}
              custom={dir}
              variants={{
                initial: d => ({ opacity: 0, x: d * 40, scale: 0.97 }),
                animate: { opacity: 1, x: 0, scale: 1 },
                exit:    d => ({ opacity: 0, x: d * -30, scale: 0.98 }),
              }}
              initial="initial" animate="animate" exit="exit"
              transition={SLIDE_T}
            >
              {item.type === "step" ? (
                <ContentCard
                  step={item.data}
                  stepNum={stepNum}
                  totalSteps={totalSteps}
                  lessonSlug={activeLesson.slug}
                  domain={activeLesson.domain}
                  onContinue={() => handleContinue(item)}
                />
              ) : (
                <QuestionCard
                  question={item.data}
                  qNum={qSeen}
                  totalQ={qItems.length}
                  domain={activeLesson.domain}
                  onContinue={() => handleContinue(item)}
                  onAnswer={handleAnswer}
                />
              )}
            </motion.div>
          </AnimatePresence>
        )}

        {/* Submitting */}
        {submitting && (
          <motion.div
            className="rounded-2xl border border-white/[0.07] bg-av-surface p-10 text-center space-y-4"
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={bouncy}
          >
            <div className="w-14 h-14 border-4 border-t-transparent rounded-full animate-spin mx-auto"
              style={{ borderColor: `${color}60`, borderTopColor: "transparent" }} />
            <p className="text-white/50 text-sm">Calculating your score...</p>
          </motion.div>
        )}

        {/* Results */}
        {mode === "result" && quizResult && (
          <ResultPanel
            result={quizResult}
            lesson={activeLesson}
            onRetry={() => {
              resetQuiz();
              setCurIdx(0);
              setMode("lesson");
              startTime.current = Date.now();
            }}
          />
        )}
      </main>
    </div>
  );
}

export default function LessonDetailPage() {
  return <AuthGuard><LessonDetailPageInner /></AuthGuard>;
}

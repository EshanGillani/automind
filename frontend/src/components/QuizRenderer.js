"use client";
/**
 * QuizRenderer — renders all question types:
 *   - multiple_choice  : single radio-style selection
 *   - multi_select     : checkbox-style with partial credit
 *   - drag_and_drop    : simplified click-to-pair UI (no HTML5 drag needed)
 *
 * Props:
 *   question  – quiz_question object from the API (no correct_answers)
 *   selected  – current selection state ({ selectedOptions: [] })
 *   onChange  – (optionIds) => void
 */
import { useState } from "react";
import { CheckIcon, XMarkIcon } from "@heroicons/react/24/solid";

export default function QuizRenderer({ question, selected = [], onChange, disabled = false, result = null }) {
  if (!question) return null;

  switch (question.question_type) {
    case "multiple_choice":
      return <MultipleChoice question={question} selected={selected} onChange={onChange} disabled={disabled} result={result} />;
    case "multi_select":
      return <MultiSelect question={question} selected={selected} onChange={onChange} disabled={disabled} result={result} />;
    case "drag_and_drop":
      return <MatchPairs question={question} selected={selected} onChange={onChange} disabled={disabled} result={result} />;
    default:
      return <p className="text-white/40">Unknown question type: {question.question_type}</p>;
  }
}

// ── Multiple choice ───────────────────────────────────────────────────────────

function MultipleChoice({ question, selected, onChange, disabled, result }) {
  return (
    <div className="space-y-3">
      <p className="font-medium text-lg">{question.question_text}</p>
      {question.options.map((opt) => {
        const isSelected  = selected[0] === opt.id;
        const isCorrect   = result?.correctAnswers?.includes(opt.id);
        const isWrong     = result && isSelected && !isCorrect;

        return (
          <button key={opt.id}
            disabled={disabled}
            onClick={() => onChange([opt.id])}
            className={`w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl border transition-all
              ${isSelected && !result   ? "border-av-primary bg-av-primary/20" : ""}
              ${!isSelected && !result  ? "border-white/10 hover:border-white/30 bg-white/5" : ""}
              ${isCorrect               ? "border-emerald-400 bg-emerald-400/10" : ""}
              ${isWrong                 ? "border-red-400 bg-red-400/10" : ""}
              ${disabled && !isSelected ? "opacity-50 cursor-default" : ""}`}
          >
            <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0
              ${isSelected && !result   ? "border-av-primary bg-av-primary" : "border-white/30"}
              ${isCorrect               ? "border-emerald-400 bg-emerald-400" : ""}
              ${isWrong                 ? "border-red-400 bg-red-400" : ""}`}>
              {(isCorrect || (isSelected && !result)) && <CheckIcon className="w-3 h-3 text-white" />}
              {isWrong && <XMarkIcon className="w-3 h-3 text-white" />}
            </span>
            <span>{opt.text}</span>
          </button>
        );
      })}
    </div>
  );
}

// ── Multi-select ──────────────────────────────────────────────────────────────

function MultiSelect({ question, selected, onChange, disabled, result }) {
  function toggle(id) {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  }

  return (
    <div className="space-y-3">
      <p className="font-medium text-lg">{question.question_text}</p>
      <p className="text-sm text-white/40">Select all that apply</p>
      {question.options.map((opt) => {
        const isSelected  = selected.includes(opt.id);
        const isCorrect   = result?.correctAnswers?.includes(opt.id);
        const isWrong     = result && isSelected && !isCorrect;
        const wasMissed   = result && !isSelected && isCorrect;

        return (
          <button key={opt.id}
            disabled={disabled}
            onClick={() => toggle(opt.id)}
            className={`w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl border transition-all
              ${isSelected && !result   ? "border-av-primary bg-av-primary/20" : ""}
              ${!isSelected && !result  ? "border-white/10 hover:border-white/30 bg-white/5" : ""}
              ${isCorrect               ? "border-emerald-400 bg-emerald-400/10" : ""}
              ${isWrong                 ? "border-red-400 bg-red-400/10" : ""}
              ${wasMissed               ? "border-amber-400 bg-amber-400/10" : ""}
              ${disabled && !isSelected && !wasMissed ? "opacity-50 cursor-default" : ""}`}
          >
            <span className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0
              ${isSelected && !result   ? "border-av-primary bg-av-primary" : "border-white/30"}
              ${isCorrect               ? "border-emerald-400 bg-emerald-400" : ""}
              ${isWrong                 ? "border-red-400 bg-red-400" : ""}
              ${wasMissed               ? "border-amber-400" : ""}`}>
              {(isSelected || isCorrect) && <CheckIcon className="w-3 h-3 text-white" />}
            </span>
            <span>{opt.text}</span>
            {wasMissed && <span className="ml-auto text-xs text-amber-400">missed</span>}
          </button>
        );
      })}
    </div>
  );
}

// ── Drag-and-drop (click-to-pair) ─────────────────────────────────────────────
// Simplified: user clicks a left item then a right item to form a pair.

function MatchPairs({ question, selected = [], onChange, disabled, result }) {
  const [activeSrc, setActiveSrc] = useState(null);

  // Build the right-side targets from correct_answer pairs (we only know options, not targets at render time)
  // The API strips correct_answers, so we derive right-side labels from the question options meta field.
  // For the seed data, right-side items are embedded in question.options as a separate set.
  // We treat options as left items and derive pairing targets from the question itself.

  // selectedPairs: [{from, to}]
  function handleSrcClick(id) {
    if (disabled) return;
    setActiveSrc(id);
  }

  function handleTgtClick(id) {
    if (disabled || !activeSrc) return;
    // Remove any existing pair for this source or target
    const filtered = selected.filter((p) => p.from !== activeSrc && p.to !== id);
    onChange([...filtered, { from: activeSrc, to: id }]);
    setActiveSrc(null);
  }

  function getPairFor(srcId) {
    return selected.find((p) => p.from === srcId);
  }

  // Target labels — for our seed data we hardcode common AV sensor targets
  const targets = question.pairingTargets ?? [
    { id: "rich_colour",          text: "Rich colour / texture" },
    { id: "precise_depth",        text: "Precise depth measurement" },
    { id: "weather_penetration",  text: "Works in rain & fog" },
  ];

  return (
    <div className="space-y-4">
      <p className="font-medium text-lg">{question.question_text}</p>
      <p className="text-sm text-white/40">Click a left item, then click its match on the right.</p>

      <div className="grid grid-cols-2 gap-3">
        {/* Left column: source items */}
        <div className="space-y-2">
          {question.options.map((opt) => {
            const pair    = getPairFor(opt.id);
            const isActive = activeSrc === opt.id;
            return (
              <button key={opt.id}
                disabled={disabled}
                onClick={() => handleSrcClick(opt.id)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-sm transition-all
                  ${isActive              ? "border-av-primary bg-av-primary/20" : ""}
                  ${pair && !isActive     ? "border-av-secondary/50 bg-av-secondary/10" : ""}
                  ${!pair && !isActive    ? "border-white/10 hover:border-white/30 bg-white/5" : ""}`}
              >
                {opt.text}
                {pair && <span className="ml-2 text-white/40 text-xs">→ {targets.find((t) => t.id === pair.to)?.text}</span>}
              </button>
            );
          })}
        </div>

        {/* Right column: target items */}
        <div className="space-y-2">
          {targets.map((tgt) => {
            const taken = selected.some((p) => p.to === tgt.id);
            return (
              <button key={tgt.id}
                disabled={disabled || !activeSrc}
                onClick={() => handleTgtClick(tgt.id)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-sm transition-all
                  ${taken    ? "border-av-secondary/50 bg-av-secondary/10" : "border-white/10 hover:border-av-primary/50 bg-white/5"}
                  ${!activeSrc ? "opacity-50 cursor-default" : ""}`}
              >
                {tgt.text}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

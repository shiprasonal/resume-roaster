import { useEffect, useRef, useState } from "react";
import { generateSkillTest, gradeShortAnswers } from "../services/gemini";

const MCQ_TIME = 30;
const SHORT_TIME = 60;

// Har skill ke 3 MCQ + 2 short answer ko ek flat list bana deta hai
function buildQuestions(testSkills, skills) {
  const list = [];
  testSkills.forEach((s, si) => {
    const name = skills[si] || s.skill;
    s.mcqs.slice(0, 3).forEach((m, i) =>
      list.push({
        id: `${si}-m${i}`,
        skill: name,
        type: "mcq",
        question: m.question,
        options: m.options,
        correctIndex: m.correctIndex,
        time: MCQ_TIME,
      })
    );
    s.shortAnswers.slice(0, 2).forEach((q, i) =>
      list.push({
        id: `${si}-s${i}`,
        skill: name,
        type: "short",
        question: q.question,
        keyPoints: q.keyPoints,
        time: SHORT_TIME,
      })
    );
  });
  return list;
}

export default function SkillTest({ skills, remaining, onFinish, onCancel }) {
  const [phase, setPhase] = useState("loading"); // loading | intro | question | grading | result | error
  const [error, setError] = useState("");
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [answers, setAnswers] = useState({});
  const [picked, setPicked] = useState(null);
  const [draft, setDraft] = useState("");
  const [summary, setSummary] = useState([]);
  const started = useRef(false);

  // Questions generate karo (sirf ek baar)
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    generateSkillTest(skills)
      .then((data) => {
        setQuestions(buildQuestions(data, skills));
        setPhase("intro");
      })
      .catch((e) => {
        setError(e.message);
        setPhase("error");
      });
  }, [skills]);

  // Har question ka timer
  useEffect(() => {
    if (phase !== "question") return;
    setTimeLeft(questions[index].time);
    const t = setInterval(() => setTimeLeft((p) => p - 1), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index]);

  // Time khatam = auto submit
  useEffect(() => {
    if (phase === "question" && timeLeft === 0) submitCurrent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  const submitCurrent = () => {
    const q = questions[index];
    const answer = q.type === "mcq" ? picked : draft.trim();
    const updated = { ...answers, [q.id]: answer };
    setAnswers(updated);
    setPicked(null);
    setDraft("");
    if (index + 1 < questions.length) setIndex(index + 1);
    else finish(updated);
  };

  const finish = async (finalAnswers) => {
    setPhase("grading");
    try {
      // Khali answers ko API ko bhejne ki zaroorat nahi, wo seedha galat
      const toGrade = questions
        .filter((q) => q.type === "short" && finalAnswers[q.id])
        .map((q) => ({
          id: q.id,
          skill: q.skill,
          question: q.question,
          keyPoints: q.keyPoints,
          answer: finalAnswers[q.id],
        }));
      const graded = toGrade.length ? await gradeShortAnswers(toGrade) : [];
      const correctMap = {};
      graded.forEach((r) => (correctMap[r.id] = r.correct));

      const result = skills.map((skill) => {
        const qs = questions.filter((q) => q.skill === skill);
        const mcq = qs.filter(
          (q) => q.type === "mcq" && finalAnswers[q.id] === q.correctIndex
        ).length;
        const short = qs.filter(
          (q) => q.type === "short" && correctMap[q.id]
        ).length;
        // Pass rule: 5 mein se kam se kam 4 sahi, aur 1 short answer sahi
        const passed = qs.length > 0 && mcq + short >= 4 && short >= 1;
        return { skill, mcq, short, passed };
      });
      setSummary(result);
      setPhase("result");
    } catch (e) {
      setError(e.message);
      setPhase("error");
    }
  };

  const q = questions[index];
  const wrap =
    "fixed inset-0 z-50 overflow-auto bg-slate-950 flex items-start justify-center p-4 md:p-10";
  const box =
    "w-full max-w-2xl p-6 rounded-2xl bg-slate-900 border border-slate-800";

  if (phase === "loading" || phase === "grading") {
    return (
      <div className={wrap}>
        <div className={`${box} text-center`}>
          <div className="mx-auto w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="mt-4 text-slate-300">
            {phase === "loading"
              ? "Generating questions for you..."
              : "Checking your answers..."}
          </p>
        </div>
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className={wrap}>
        <div className={box}>
          <p className="text-rose-400">{error}</p>
          <button
            onClick={onCancel}
            className="mt-4 px-5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  if (phase === "intro") {
    return (
      <div className={wrap}>
        <div className={box}>
          <h2 className="text-2xl font-bold">Skill Verification Test</h2>
          <p className="text-slate-400 text-sm mt-1">
            Skills: {skills.join(", ")}
           {remaining > 1 && ` · ${remaining - 1} test${remaining - 1 === 1 ? '' : 's'} remaining after this`}
          </p>
          <ul className="mt-4 space-y-2 text-sm text-slate-300 list-disc pl-5">
            <li>3 MCQs (30s each) + 2 short answers (60s each) per skill</li>
            <li>Time expired = marked incorrect</li>
            <li>No going back or skipping questions</li>
            <li>Pasting is disabled in short answers; type your own response</li>
            <li>Requires at least 4 of 5 correct, including at least 1 short answer</li>
            <li>Only verified skills will be added to your resume</li>
          </ul>
          <div className="mt-6 flex gap-3">
            <button
              onClick={() => setPhase("question")}
              className="px-6 py-2 rounded-lg font-semibold bg-indigo-600 hover:bg-indigo-500"
            >
              Start test
            </button>
            <button
              onClick={onCancel}
              className="px-6 py-2 rounded-lg bg-slate-800 hover:bg-slate-700"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "result") {
    const passedSkills = summary.filter((s) => s.passed).map((s) => s.skill);
    return (
      <div className={wrap}>
        <div className={box}>
          <h2 className="text-2xl font-bold">Result</h2>
          <div className="mt-4 flex flex-col gap-3">
            {summary.map((s) => (
              <div
                key={s.skill}
                className={`p-3 rounded-lg border ${
                  s.passed
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : "border-rose-500/40 bg-rose-500/10"
                }`}
              >
                <p className="font-semibold">
                  {s.passed ? "✓ Verified" : "✗ Not verified"}: {s.skill}
                </p>
                <p className="text-xs text-slate-400">
                  MCQ {s.mcq}/3 · Short answers {s.short}/2
                </p>
              </div>
            ))}
          </div>
          <button
            onClick={() => onFinish(passedSkills, skills)}
            className="mt-6 px-6 py-2 rounded-lg font-semibold bg-indigo-600 hover:bg-indigo-500"
          >
            Continue
          </button>
        </div>
      </div>
    );
  }

  // phase === "question"
  const total = questions[index].time;
  return (
    <div className={wrap}>
      <div className={box}>
        <div className="flex items-center justify-between text-sm text-slate-400">
          <span>
            Q {index + 1}/{questions.length} · {q.skill}
          </span>
          <span
            className={`font-bold text-lg ${
              timeLeft <= 10 ? "text-rose-400" : "text-emerald-400"
            }`}
          >
            {Math.max(timeLeft, 0)}s
          </span>
        </div>
        <div className="mt-2 h-1.5 rounded bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-indigo-500 transition-all duration-1000 ease-linear"
            style={{ width: `${(Math.max(timeLeft, 0) / total) * 100}%` }}
          />
        </div>

        <p className="mt-5 text-lg">{q.question}</p>

        {q.type === "mcq" ? (
          <div className="mt-4 flex flex-col gap-2">
            {q.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => setPicked(i)}
                className={`text-left px-4 py-3 rounded-lg border transition ${
                  picked === i
                    ? "bg-indigo-500/30 border-indigo-400"
                    : "bg-slate-950 border-slate-700 hover:bg-slate-800"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onPaste={(e) => e.preventDefault()}
            onCopy={(e) => e.preventDefault()}
            placeholder="Write in your own words in 1-2 lines..."
            className="mt-4 w-full h-32 p-3 rounded-xl bg-slate-950 border border-slate-700 focus:border-indigo-500 outline-none resize-none text-sm"
          />
        )}

        <button
          onClick={submitCurrent}
          className="mt-5 px-6 py-2 rounded-lg font-semibold bg-indigo-600 hover:bg-indigo-500"
        >
          {index + 1 === questions.length ? "Finish" : "Next"}
        </button>
      </div>
    </div>
  );
}
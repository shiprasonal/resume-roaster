import { useState } from "react";
import { analyzeResume, generateImprovedResume } from "./services/gemini";
import { downloadResumePDF } from "./utils/resumePdf";
import { splitIntoBatches } from "./utils/batches";
import SkillTest from "./components/SkillTest";
import ResumeInput from "./components/ResumeInput";
import ScoreGauge from "./components/ScoreGauge";
import KeywordList from "./components/KeywordList";
import RoastCard from "./components/RoastCard";
import BulletRewrites from "./components/BulletRewrites";


export default function App() {
  const [resume, setResume] = useState("");
  const [jd, setJd] = useState("");
  const [level, setLevel] = useState("mild");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [selected, setSelected] = useState([]);
  const [verified, setVerified] = useState([]);
  const [testBatch, setTestBatch] = useState(null);

  const handleAnalyze = async () => {
    if (resume.trim().length < 50 || jd.trim().length < 30) {
      setError("Please enter both the resume and the job description properly.");
      return;
    }
    setError("");
    setLoading(true);
    setResult(null);
    setSelected([]);
    setVerified([]);
    try {
      const data = await analyzeResume({
        resume,
        jobDescription: jd,
        roastLevel: level,
      });
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
    
      const toggleSkill = (skill) => {
    setSelected((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  // Jo skills abhi tak verify nahi hui, unke batches (4-4-2 style)
  const pending = selected.filter((s) => !verified.includes(s));
  const batches = splitIntoBatches(pending);

    const handleStartTest = () => setTestBatch(batches[0]);

  const handleTestFinish = (passed, tested) => {
    setVerified((prev) => [...prev, ...passed]);
    // Fail hui skills selection se hat jaati hain, taaki agla batch sirf baaki skills ka ho
    setSelected((prev) =>
      prev.filter((s) => !tested.includes(s) || passed.includes(s))
    );
    setTestBatch(null);
  };

    const handleDownload = async () => {
    setError("");
    setDownloading(true);
    try {
      const improved = await generateImprovedResume({
        resume,
        jobDescription: jd,
        analysis: result,
        verifiedSkills: verified,
      });
      downloadResumePDF(improved);
    } catch (e) {
      setError(e.message);
    } finally {
      setDownloading(false);
    }
  };







  return (
    <div className="min-h-screen max-w-6xl mx-auto px-4 py-10">
      <header className="text-center mb-10">
        <h1 className="text-4xl font-extrabold bg-gradient-to-r from-indigo-400 to-rose-400 bg-clip-text text-transparent">
          Resume Roaster
        </h1>
        <p className="text-slate-400 mt-2">
          ATS score, honest roast, and better bullet points. Powered by Gemini.
        </p>
      </header>

               <div className="grid md:grid-cols-2 gap-6 items-stretch">
        <ResumeInput resume={resume} setResume={setResume} />
        <div className="flex flex-col gap-2">
          <label className="font-semibold text-slate-200">
            Job Description
          </label>
                   <textarea
            value={jd}
            onChange={(e) => setJd(e.target.value)}
            placeholder="Paste job description..."
            className="h-72 p-3 rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 outline-none resize-none text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 mt-6">
        <div className="flex rounded-lg overflow-hidden border border-slate-700">
          {["mild", "savage"].map((l) => (
            <button
              key={l}
              onClick={() => setLevel(l)}
              className={`px-4 py-2 text-sm capitalize transition ${
                level === l
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-900 text-slate-400 hover:bg-slate-800"
              }`}
            >
              {l === "savage" ? "🔥 Savage" : "😏 Mild"}
            </button>
          ))}
        </div>
        <button
          onClick={handleAnalyze}
          disabled={loading}
          className="px-8 py-2.5 rounded-lg font-semibold bg-gradient-to-r from-indigo-500 to-rose-500 hover:opacity-90 disabled:opacity-50 transition"
        >
          {loading ? "Analyzing..." : "Analyze Resume"}
        </button>
      </div>

            {testBatch && (
        <SkillTest
          skills={testBatch}
          remaining={batches.length}
          onFinish={handleTestFinish}
          onCancel={() => setTestBatch(null)}
        />
      )}

      {error && <p className="mt-4 text-center text-rose-400 text-sm">{error}</p>}

      {loading && (
        <div className="mt-10 flex justify-center">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {result && (
        <div className="mt-10 flex flex-col gap-6">
          <div className="flex flex-col md:flex-row items-center gap-6 p-6 rounded-xl bg-slate-900 border border-slate-800">
            <ScoreGauge score={result.atsScore} />
            <p className="text-slate-300 leading-relaxed">{result.summary}</p>
          </div>
                    <KeywordList
            matched={result.matchedKeywords}
            missing={result.missingKeywords}
            selected={selected}
            onToggle={toggleSkill}
            verified={verified}
          />
          {pending.length > 0 && (
            <div className="p-4 rounded-xl bg-slate-900 border border-indigo-500/40 flex flex-col md:flex-row items-center justify-between gap-3">
              <p className="text-sm text-slate-300">
                {pending.length} skill(s) selected →{" "}
                <span className="text-indigo-300 font-semibold">
                  {batches.length} test(s)
                </span>{" "}
                ({batches.map((b) => b.length).join(" + ")} skills)
              </p>
              <button
                onClick={handleStartTest}
                className="px-6 py-2 rounded-lg font-semibold bg-indigo-600 hover:bg-indigo-500 transition"
              >
                Verify my skills
              </button>
            </div>
          )}
          <RoastCard roast={result.roast} level={level} />
          <BulletRewrites rewrites={result.rewrites} />
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="self-center px-8 py-3 rounded-lg font-semibold bg-gradient-to-r from-emerald-500 to-indigo-500 hover:opacity-90 disabled:opacity-50 transition"
          >
          {downloading
              ? "Creating your resume..."
              : "Update resume and download"}
          </button>
        </div>
      )}
    </div>
  );
}
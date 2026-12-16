import { useState } from "react";
import { extractTextFromPDF } from "../utils/pdf";

export default function ResumeInput({ resume, setResume }) {
  const [parsing, setParsing] = useState(false);
  const [fileName, setFileName] = useState("");

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    try {
      const text = await extractTextFromPDF(file);
      setResume(text);
      setFileName(file.name);
    } catch (err) {
      console.error(err);
      alert("Couldn't read the PDF. Please paste the text.");
    } finally {
      setParsing(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label className="font-semibold text-slate-200">Your Resume</label>
        <label className="cursor-pointer text-sm px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 transition">
          {parsing ? "Reading..." : "Upload PDF"}
          <input
            type="file"
            accept="application/pdf"
            onChange={handleFile}
            className="hidden"
          />
        </label>
      </div>
      {fileName && <p className="text-xs text-emerald-400">Loaded: {fileName}</p>}
               <textarea
        value={resume}
        onChange={(e) => setResume(e.target.value)}
       placeholder="Paste resume text or upload PDF..."
        className="h-72 p-3 rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 outline-none resize-none text-sm"
      />
    </div>
  );
}
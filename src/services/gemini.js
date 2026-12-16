const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const MODEL = import.meta.env.VITE_GEMINI_MODEL || "gemini-2.5-flash";
const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

// Gemini ko batate hain ki output EXACTLY kis shape mein chahiye
const responseSchema = {
  type: "OBJECT",
  properties: {
    atsScore: { type: "INTEGER" },
    summary: { type: "STRING" },
    matchedKeywords: { type: "ARRAY", items: { type: "STRING" } },
    missingKeywords: { type: "ARRAY", items: { type: "STRING" } },
    roast: { type: "STRING" },
    rewrites: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          original: { type: "STRING" },
          improved: { type: "STRING" },
          reason: { type: "STRING" },
        },
        required: ["original", "improved", "reason"],
      },
    },
  },
  required: [
    "atsScore",
    "summary",
    "matchedKeywords",
    "missingKeywords",
    "roast",
    "rewrites",
  ],
};

export async function analyzeResume({ resume, jobDescription, roastLevel }) {
  if (!API_KEY) throw new Error("API key is missing. Please check your .env file.");

  const tone =
    roastLevel === "savage"
      ? "Savage, sarcastic and funny like a stand-up comedian, but still based on real issues in the resume."
      : "Light-hearted and playful, gently teasing, but encouraging.";

  const prompt = `
You are a strict ATS (Applicant Tracking System) and a witty career coach.

Compare the RESUME against the JOB DESCRIPTION and return JSON.

Rules:
- atsScore: integer 0-100. Score ONLY on objective factors: keyword match with the JD (60%), relevance of experience (25%), and quantified impact (15%). The roast tone must NEVER influence this score. Be consistent: the same resume and JD must always get nearly the same score.
- summary: 2 sentences, honest overall assessment.
- matchedKeywords: important keywords from the JD that ARE in the resume (max 12).
- missingKeywords: important keywords from the JD that are MISSING (max 12).
- roast: 3-4 sentences. Tone: ${tone} Never insult the person, only the resume.
- rewrites: pick the 4 weakest bullet points from the resume and rewrite them with
  strong action verbs and measurable impact. Do not invent fake companies, but you may
  suggest realistic placeholders like "X%" where numbers are missing.

RESUME:
"""
${resume}
"""

JOB DESCRIPTION:
"""
${jobDescription}
"""
`;

  const res = await fetch(URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": API_KEY,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.2,
      },
    }),
  });

  if (!res.ok) {
    if (res.status === 429)
      throw new Error("Rate limit hit (free tier). Please wait 1 minute and try again.");
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Request failed (${res.status})`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Received an empty response from AI. Please try again.");

  return JSON.parse(text);
}


const resumeSchema = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" },
    contact: { type: "STRING" },
    summary: { type: "STRING" },
    skills: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          category: { type: "STRING" },
          items: { type: "STRING" },
        },
        required: ["category", "items"],
      },
    },
    experience: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          company: { type: "STRING" },
          duration: { type: "STRING" },
          bullets: { type: "ARRAY", items: { type: "STRING" } },
        },
        required: ["title", "company", "duration", "bullets"],
      },
    },
    projects: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          tech: { type: "STRING" },
          bullets: { type: "ARRAY", items: { type: "STRING" } },
        },
        required: ["name", "tech", "bullets"],
      },
    },
    education: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          degree: { type: "STRING" },
          institute: { type: "STRING" },
          duration: { type: "STRING" },
        },
        required: ["degree", "institute", "duration"],
      },
    },
    certifications: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: [
    "name",
    "contact",
    "summary",
    "skills",
    "experience",
    "projects",
    "education",
    "certifications",
  ],
};

export async function generateImprovedResume({
  resume,
  jobDescription,
  analysis,
  verifiedSkills = [],
}) {
  if (!API_KEY) throw new Error("API key is missing. Please check your .env file.");

  const prompt = `
You are an expert resume writer. Rewrite the candidate's resume so it is optimized for the JOB DESCRIPTION and returns JSON.

STRICT RULES:
- Use ONLY facts present in the ORIGINAL RESUME. Never invent employers, projects, degrees, certifications, or numbers.
- NEVER add a skill or technology that is not supported by the original resume (for example, do not add TypeScript or unit testing if the candidate has not used them).
- Do NOT upgrade the candidate's level. If the original says "participated in training", "studied", "learned" or "basics", keep that level. Never change it to "developed", "built", "engineered" or "implemented".
- Only list a skill under Technical Skills if the original resume lists it in its skills section OR the candidate used it in a project or work task. A technology that appears only in a training/learning bullet must NOT go into Technical Skills as a skill. It may stay only inside that same training bullet.
- Keep "(Basics)" tags exactly as in the original, for example "React.js (Basics)".
- Skills the candidate verified through the test are listed in VERIFIED SKILLS below. Only those new skills may be added.
- Do NOT use placeholders like [X] or X%. If a metric is unknown, write the bullet without a number.
- Start every bullet with a strong action verb. Keep bullets concise (max 2 lines each).
- Reorder and rephrase skills so the ones relevant to the JD come first. Use keywords from the JD only where the resume truly supports them.
- Apply the improvements suggested in the ANALYSIS below.
- summary: 2-3 sentence professional summary for this target role.
- contact: one line with phone, email and links exactly as in the original.
- skills: group into categories (e.g. "Web Technologies", "Tools & Frameworks").
- Keep education and certifications accurate to the original.

ORIGINAL RESUME:
"""
${resume}
"""

JOB DESCRIPTION:
"""
${jobDescription}
"""

VERIFIED SKILLS (passed the skill test, safe to add):
"""
${verifiedSkills.length ? verifiedSkills.join(", ") : "None"}
"""
ANALYSIS (suggested improvements):
"""
${JSON.stringify(analysis)}
"""
`;

  const res = await fetch(URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": API_KEY,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: resumeSchema,
        temperature: 0.3,
      },
    }),
  });

  if (!res.ok) {
    if (res.status === 429)
      throw new Error("Rate limit hit (free tier). Please wait 1 minute and try again.");
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Request failed (${res.status})`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Received an empty response from AI. Please try again.");

  return JSON.parse(text);
}
// ---------- Skill Verification Test ----------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Common helper: Gemini call + auto-retry (503/429 pe 3 baar try karta hai)
async function callGemini(prompt, schema, temperature) {
  if (!API_KEY) throw new Error("API key is missing. Please check your .env file.");

  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: schema,
          temperature,
        },
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("Received an empty response from AI. Please try again.");
      return JSON.parse(text);
    }

    const retryable = res.status === 503 || res.status === 429;
    if (retryable && attempt < 3) {
      await sleep(2000 * attempt);
      continue;
    }
    if (res.status === 429)
      throw new Error("Rate limit hit (free tier). Please wait 1 minute and try again.");
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Request failed (${res.status})`);
  }
}

const testSchema = {
  type: "OBJECT",
  properties: {
    skills: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          skill: { type: "STRING" },
          mcqs: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                question: { type: "STRING" },
                options: { type: "ARRAY", items: { type: "STRING" } },
                correctIndex: { type: "INTEGER" },
              },
              required: ["question", "options", "correctIndex"],
            },
          },
          shortAnswers: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                question: { type: "STRING" },
                keyPoints: { type: "STRING" },
              },
              required: ["question", "keyPoints"],
            },
          },
        },
        required: ["skill", "mcqs", "shortAnswers"],
      },
    },
  },
  required: ["skills"],
};

export async function generateSkillTest(skills) {
  const prompt = `
You are a technical interviewer for a Junior Frontend Developer (fresher) role.
Create a skill verification test for these skills: ${skills.join(", ")}.

For EACH skill create:
- exactly 3 multiple choice questions, each with exactly 4 options and one correct answer (correctIndex is 0-3). Vary the position of the correct answer.
- exactly 2 short answer questions. Each must be answerable in 1-2 sentences within 60 seconds. "keyPoints" = the main ideas a correct answer must contain (used later for grading).

Rules:
- Return the skills in the same order as given.
- Test real understanding and practical use, not memorized definitions. Prefer small scenarios ("what happens if...", "which would you use when...").
- Fresher level difficulty: fair, but a person who never used the skill should not be able to guess it.
- Keep every question short (max 2 lines) so it can be read in a few seconds.
- No trick questions. No questions that need long code.
`;
  const data = await callGemini(prompt, testSchema, 0.5);
  return data.skills;
}

const gradeSchema = {
  type: "OBJECT",
  properties: {
    results: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          correct: { type: "BOOLEAN" },
          feedback: { type: "STRING" },
        },
        required: ["id", "correct", "feedback"],
      },
    },
  },
  required: ["results"],
};

// items: [{ id, skill, question, keyPoints, answer }]
export async function gradeShortAnswers(items) {
  const prompt = `
You are grading short answers from a fresher developer's skill test.
For each item decide if the answer is correct.

Rules:
- Mark correct=true only if the answer shows the main idea from keyPoints in the candidate's own words.
- Ignore spelling, grammar and language mix (English/Hindi/Hinglish).
- A blank, vague, off-topic or "I don't know" answer is correct=false.
- feedback: one short sentence (max 15 words).
- Return one result per item with the same id.

ITEMS:
${JSON.stringify(items)}
`;
  const data = await callGemini(prompt, gradeSchema, 0);
  return data.results;
}
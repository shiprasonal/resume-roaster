# 🔥 Resume Roaster

An AI-powered resume analyzer built with React, Tailwind CSS and the Gemini API. Upload or paste your resume, add a job description, and Resume Roaster gives you an ATS score, a funny but honest roast, better bullet points, and a skill verification test. At the end you can download an improved resume as a PDF.

**Live demo:** [https://resume-roaster-ecru.vercel.app](https://resume-roaster-ecru.vercel.app)

## ✨ Features

- Upload a PDF resume (text is extracted in the browser) or paste the text.
- ATS score out of 100 with a score gauge, based on keyword match, relevance and impact.
- Matched and missing keywords compared with the job description.
- Roast in two tones: 😏 Mild or 🔥 Savage.
- The 4 weakest bullet points rewritten with strong action verbs.
- Skill verification test: select missing keywords you really know and take a test on them.
  - Skills are tested in batches (4 + 4 + 2 style).
  - Each skill has 3 multiple choice questions and 2 short answer questions.
  - Short answers are graded by AI, and only verified skills are added to your resume.
- "Update resume and download": generates an improved resume and saves it as a PDF.
- Automatic retry when the AI is busy (503) or rate limited (429).
- Loading spinner, friendly error messages and a responsive layout.

## 🛠️ Tech Stack

| Technology | Purpose |
| --- | --- |
| React + Vite | Component-based UI and fast development setup |
| Tailwind CSS | Responsive styling and layout |
| Node.js + Express | Small backend that keeps the Gemini API key secret |
| Gemini API (REST + fetch) | ATS analysis, resume rewrite, skill test and grading as structured JSON |
| pdf.js (pdfjs-dist) | Reads text from an uploaded PDF resume |
| jsPDF | Creates the improved resume PDF |
| ESLint + Git | Code quality and version control |

## 🔐 How It Works

1. The browser never talks to Gemini directly. It sends the prompt to an Express server, and the server calls the Gemini API using a secret key stored in an environment variable. This keeps the key out of the frontend code.
2. The server retries automatically when the AI is busy (503) or rate limited (429).
3. The app shows the score, keywords, roast and bullet rewrites.
4. You select the missing skills you know, and the app creates a short test for them. Multiple choice answers are checked in the app, and short answers are graded by the AI.
5. Verified skills are passed to the resume rewrite step. The prompt tells the AI to use only facts from your original resume and never invent skills, employers or numbers.
6. The improved resume is turned into a PDF in the browser.

## 📁 Project Structure

```
resume-roaster/
├── public/
├── server/
│   └── index.js          # Express server, keeps the Gemini key secret
├── src/
│   ├── components/       # ResumeInput, ScoreGauge, KeywordList, RoastCard, BulletRewrites, SkillTest
│   ├── services/
│   │   └── gemini.js     # Prompts and schemas, calls the Express server
│   ├── utils/
│   │   ├── pdf.js        # Reads text from a PDF resume
│   │   ├── resumePdf.js  # Builds the improved resume PDF
│   │   └── batches.js    # Splits skills into test batches
│   ├── App.jsx
│   └── main.jsx
└── package.json
```

## 🚀 Installation

1. Clone the repository:

```
git clone https://github.com/shiprasonal/resume-roaster.git
cd resume-roaster
npm install
```

2. Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/).

3. Create a `.env` file in the project root:

```
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=your_model_name
```

`GEMINI_MODEL` is optional. If you skip it, the server uses `gemini-2.5-flash`. Model names change over time, so check the Gemini API documentation if you see a "model not found" error.

4. Start the backend server in one terminal:

```
node server/index.js
```

5. Start the frontend in a second terminal:

```
npm run dev
```

6. Open `http://localhost:5173` in your browser.

## 🔎 How to Use

1. Upload your resume PDF or paste the text.
2. Paste the job description.
3. Choose Mild or Savage and click **Analyze Resume**.
4. Read the score, keywords, roast and bullet rewrites.
5. Select the missing skills you know and click **Verify my skills**.
6. Click **Update resume and download** to get your improved resume.

## ⚠️ Notes

- Results are AI-generated guidance. Always check the improved resume before sending it to a company.
- The Gemini API key lives only on the server, in the `.env` file. The browser never sees it.
- Never commit your `.env` file. It is listed in `.gitignore`.
- The free tier has rate limits. If you see a rate limit message, wait a minute and try again.

## 💡 What I Learned

- Building a small Express backend so the API key never reaches the browser.
- Getting structured JSON from an AI using response schemas.
- Writing strict prompts so the AI does not invent skills or inflate experience.
- Retrying failed API calls with a delay when the service is busy.
- Reading PDFs and generating PDFs in the browser.
- Building a responsive UI with React and Tailwind CSS.
- Using Git and GitHub, and keeping secrets out of a repository with `.gitignore`.s

## 👩‍💻 Author

**Shipra Sonal**

[GitHub](https://github.com/shiprasonal) · [LinkedIn](https://www.linkedin.com/in/shipra-sonal-554a50258/)


⭐ If you find this project interesting, feel free to explore the repository!
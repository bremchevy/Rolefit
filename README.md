# RoleFit

Job Match Grader & Resume Rubric Analyzer.

RoleFit scores a resume against a job description with a transparent 5-dimension rubric. If you only have a resume, it can infer a realistic target posting first.

1. Required Skills & Technical Coverage
2. Measurable Impact & Quantification
3. Role & Seniority Alignment
4. ATS & Keyword Readiness
5. Clarity & Conciseness

Each dimension is scored 0–20. The overall score is the sum, 0–100. Evaluation runs on the server with no API key.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm test
npm run typecheck
npm run build
```

## API

- `POST /api/analyze` — evaluate resume + job description; infers a JD when none is provided
- `POST /api/infer-jd` — synthesize a target job description from resume text
- `POST /api/parse-pdf` — extract text from `.pdf`, `.txt`, or `.md`, and return a page-1 preview for PDFs
- `GET /api/history` — recent evaluations for this browser session
- `GET /api/history/[id]` — restore one saved evaluation

History is stored in Postgres when `DATABASE_URL` is set, and in local PGlite otherwise.

Built by Raji Ayatullah · [ayatullahraji.is-a.dev](https://ayatullahraji.is-a.dev/)

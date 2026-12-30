export type Preset = {
  id: string;
  label: string;
  blurb: string;
  resume: string;
  jobDescription: string;
};

export const PRESETS: Preset[] = [
  {
    id: "product-engineer",
    label: "Product Engineer @ Startup",
    blurb: "Full-stack shipping role with product judgment",
    resume: `Maya Chen
Product Engineer
maya.chen@example.com · +1 415 555 0148 · San Francisco

Summary
Product-minded engineer with 4 years building customer-facing web apps. Comfortable owning a feature from sketch to production and explaining tradeoffs to design and support.

Experience
Product Engineer, Northline — 2022 to Present
- Shipped a self-serve billing upgrade flow in React, TypeScript, and Node.js used by 1,800 accounts.
- Built internal admin tools with PostgreSQL and REST APIs that cut support lookup time for the ops team.
- Worked on onboarding and helped the team improve activation.
- Responsible for maintaining the design system and collaborating with designers.
- Wrote GitHub Actions CI for the web app and kept the release checklist current.
- Partnered with support to reproduce billing defects and close the loop with customers.

Software Engineer, Fieldnote — 2020 to 2022
- Implemented dashboard views in React and JavaScript for field operators.
- Assisted with API endpoints and bug fixes across the stack.
- Documented release notes for weekly deploys.

Education
B.Sc. Computer Science, University of Washington

Skills
JavaScript, TypeScript, React, Node.js, PostgreSQL, REST, Git, CSS, HTML, GitHub Actions`,
    jobDescription: `Product Engineer
Early-stage B2B startup

We need a product engineer who can own ambiguous problems and ship end to end.

Requirements
- 3+ years building production web products
- Strong TypeScript, React, and Node.js
- Experience with PostgreSQL and REST APIs
- Product sense: you talk to users and make tradeoffs
- You have shipped features with measurable outcomes

Nice to have
- GraphQL
- Feature flags
- A/B testing
- Observability with Sentry or Datadog
- Next.js`,
  },
  {
    id: "ai-evaluation",
    label: "AI Evaluation Specialist",
    blurb: "Rubric design, factuality, and written evals",
    resume: `Jordan Hale
AI Evaluation Specialist
jordan.hale@example.com · Remote

Summary
Evaluator with 900+ hours scoring LLM reasoning, factuality, and instruction following. Designs rubrics and writes calibration notes for rater pools.

Experience
AI Evaluation Specialist, Independent contracts — 2023 to Present
- Evaluated 4,200+ model responses for factuality, reasoning, and safety against project rubrics.
- Designed a 5-dimension rubric for citation quality and trained 12 raters on edge cases.
- Wrote weekly disagreement notes that reduced repeat calibration errors.
- Reviewed adversarial prompts and flagged jailbreak-style failures for the research team.
- Helped with spreadsheet tracking and various QA tasks.
- Compared pairwise model outputs and recorded the deciding rubric line for each win.

Research Assistant, City Lab — 2021 to 2023
- Annotated dialogue turns for a campus NLP study.
- Supported literature reviews on evaluation methods.
- Prepared weekly coding sheets for the faculty lead.

Education
B.Sc. Computer Science, First Class

Skills
LLM evaluation, rubric design, factuality, written feedback, prompt review, annotation, attention to detail, red teaming`,
    jobDescription: `AI Evaluation Specialist

We are hiring an evaluator to design and run rigorous LLM assessments.

Requirements
- Hands-on LLM evaluation experience
- Rubric design and clear written feedback
- Factuality and hallucination review
- Strong written communication
- Careful annotation judgment

Preferred
- Python
- SQL
- Inter-annotator agreement methods
- Red teaming
- Experience with RAG evaluation`,
  },
  {
    id: "frontend-engineer",
    label: "Frontend Engineer",
    blurb: "UI craft, accessibility, and performance",
    resume: `Sam Okonkwo
Frontend Developer
sam.okonkwo@example.com · Lagos / Remote

Summary
Frontend developer focused on React interfaces and clean CSS. Enjoys turning product specs into usable screens for web apps.

Experience
Frontend Developer, Harbor Apps — 2021 to Present
- Built marketing and dashboard pages in React and TypeScript.
- Worked on CSS layouts and responsive fixes across breakpoints.
- Helped implement a component library with the design team.
- Responsible for various UI bugs and polish tasks.
- Collaborated with backend engineers on REST API integration.
- Updated copy and spacing after design reviews.

Junior Frontend Developer, Lumen Studio — 2020 to 2021
- Converted Figma frames into HTML and CSS pages.
- Fixed layout issues reported by QA.

Education
B.Sc. Information Systems

Skills
React, TypeScript, JavaScript, CSS, HTML, Git, Figma`,
    jobDescription: `Frontend Engineer

Join a product team that cares about interface quality.

Requirements
- 3+ years of frontend engineering
- Expert React and TypeScript
- Strong CSS and responsive layout
- Accessibility (WCAG) in production UI
- Automated testing with Jest or Playwright
- Performance work: Core Web Vitals or similar

Nice to have
- Next.js
- Design systems
- Storybook`,
  },
];

export function getPreset(id: string): Preset | undefined {
  return PRESETS.find((preset) => preset.id === id);
}

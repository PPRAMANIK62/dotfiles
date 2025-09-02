# AI Resume Optimizer – Development Planning Checklist

---

## Epic 1 – Core AI Engine (Weeks 1-2)

- [ ] **(SP 1)** Create job-description parsing API route
      Parse raw text, URL content, or uploaded docs into a structured JSON object (`JobAnalysis`). - Accept `POST /api/analyze-job` with `source` and `content` parameters. - Return skills, experience level, keywords, culture hints, and priority scores in < 3 s.
- [ ] **(SP 2)** Implement OpenAI integration with custom prompts
      Configure the OpenAI SDK, securely load the API key in Next.js, and wrap calls with retry \& usage logging. - Provide a generic `callOpenAI(model, prompt, opts)` helper with rate-limit backoff. - Log token usage per user for future billing and abuse monitoring.
- [ ] **(SP 1)** Build skill-extraction \& categorization logic
      Use keyword dictionaries + GPT “extract skills” function call to identify hard/soft skills. - Map results to `Skill{ name, category, seniorityScore }`. - Store in the `JobAnalysis` record for later ATS scoring.
- [ ] **(SP 1)** Create requirement-importance scoring algorithm
      Weight each extracted requirement 1-10 based on keyword frequency, placement, and recruiter heuristics. - Persist scores to drive the “matching tips” UI and ATS score.
- [ ] **(SP 1)** Design job-analysis results UI component
      Front-end React card that shows skill chips, radar chart, and priority list with smooth entrance animation.
- [ ] **(SP 1)** Add URL-scraping capability for job postings
      Fetch HTML, strip boilerplate, and pass main description to analyzer. - Sanitize to prevent SSRF and XSS.
- [ ] **(SP 1)** Implement PDF/DOC file-upload handler
      Use `next-connect` + `busboy` to stream uploads, extract text via pdf-parse \& mammoth. - Enforce 2 MB limit, show progress bar.
- [ ] **(SP 2)** Design prompt-engineering system for resume content
      Centralize liquid-template prompts per section, tone, and industry. - Version prompts in Git, allow hot-reload without redeploy.
- [ ] **(SP 2)** Create achievement quantification logic
      Convert verbs + objects into quantified results (“Increased X by Y%”). - GPT function call returns triplet {action, metric, impact}. - Fallback heuristic if numbers absent.
- [ ] **(SP 2)** Build industry-specific content templates
      20 JSON templates keyed by `industryId` with default verbs, metrics, and jargon.
- [ ] **(SP 1)** Implement tone-adjustment algorithms
      Sentiment analysis → style-transfer prompt that rewrites without altering factual content. - Support professional / executive / creative tones.
- [ ] **(SP 1)** Expose content-generation API endpoints
      `POST /api/generate-content` accepts `sectionType`, `tone`, `payload` and streams chunks (SSE).
- [ ] **(SP 1)** Create real-time content preview system
      Use React-Query to subscribe to SSE, updating the preview area with typing-style animation.
- [ ] **(SP 1)** Build content regeneration \& inline editor
      “Regenerate” button cancels prior call, shows spinner, replaces text; inline Rich-Text editor with slash-command palette.

---

## Epic 2 – User Experience \& Interface (Weeks 2-3)

- [ ] **(SP 1)** Design responsive layout system
      Tailwind container + 12-col grid; breakpoints lg/md/sm; dark-mode ready with CSS variables.
- [ ] **(SP 1)** Create step-by-step wizard component
      Five-step `Stepper` with clickable bullets, ARIA roles, and animated bar indicating completion %.
- [ ] **(SP 1)** Implement drag-and-drop section reordering
      Use `@dnd-kit` to reorder resume sections; persist order to local state \& DB.
- [ ] **(SP 1)** Build real-time auto-save system
      Debounce 2 s, diff-check before network write; optimistic UI toast “Saved ✓”.
- [ ] **(SP 2)** Develop ATS scoring algorithm \& service
      Combine formatting, keywords, structure, readability, file-format rules into composite 0-100 score. - Expose `/api/ats-score` and cache per resume version.
- [ ] **(SP 1)** Design score-visualization components
      Donut chart with animated stroke; accordion of rule details with green/yellow/red icons.

---

## Epic 3 – Data Management \& Integrations (Week 3)

- [ ] **(SP 1)** Set up LinkedIn OAuth 2.0 flow
      NextAuth provider, scope `r_liteprofile r_emailaddress r_organization_social`. - Store access-token encrypted; refresh silently.
- [ ] **(SP 1)** Create LinkedIn data-import pipeline
      Fetch profile, positions, education; map to internal `ResumeSection` and show diff-preview UI.
- [ ] **(SP 1)** Build PDF \& Word export service
      Use `react-pdf` for PDF; `docx` package for .docx; ensure identical typography across formats.
- [ ] **(SP 1)** Implement user auth \& RBAC
      NextAuth credentials + social; basic “free” vs “pro” role claims in JWT.
- [ ] **(SP 2)** Integrate Stripe payments \& webhooks
      Checkout session, customer portal, usage metering for token limits; handle `invoice.paid` → upgrade role.
- [ ] **(SP 1)** Develop user dashboard \& profile management
      Editable name/photo; billing status card; usage stats chart; ability to delete account (GDPR).

---

### Legend

- **SP** = Story Points (1 = ≤ 1 day, 2 = up to 2 days of focused solo work)
- Tasks are complete when their acceptance criteria are met, code reviewed, and merged to `main`.

---

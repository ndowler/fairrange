# FairRange

A portfolio demo that turns a job title, a location and an experience level into a
documented salary range for a job posting. It adds a pay-transparency checklist for the
posting's jurisdictions and a PDF that records how the range was computed.

Built with Next.js, TypeScript, Prisma (SQLite), React PDF and Vitest.

## Read this first

- **The bundled wage data is made up.** Demo mode uses fixture numbers shaped like the
  percentiles in the US Bureau of Labor Statistics OEWS survey. They are not real BLS
  figures. Do not use them for a real posting.
- **This is not legal advice.** The jurisdiction summaries were checked against
  official sources on 2026-12-21 (`REVIEWED_AT` in `src/data/compliance-rules.ts`). No
  lawyer has reviewed them. Fields that could not be confirmed are marked unverified. The
  list is not complete: Maine, Virginia and several cities, for example, are not covered.
- **Nothing is for sale.** The prices and plans in the UI are placeholders for the
  simulated checkout.

## Run it

Needs Node.js 20.9 or later. No API keys or accounts are needed.

```bash
npm ci
cp .env.example .env
npm run db:setup     # creates prisma/dev.db and loads rules and fixture wage data
npm run dev          # http://localhost:3000
```

Two scenarios to try:

- **Maintenance Supervisor, Spokane, WA, senior.** Confirm the occupation (SOC 49-1011),
  complete the simulated checkout, then download the PDF.
- **Production Supervisor, Spokane, WA.** The metro figure is marked as suppressed, so the
  app falls back to state data and says so.

## What works in demo mode

- Title-to-occupation search over a bundled index of 20 common occupations, with a step
  where the user confirms the match
- Range calculation with a metro, state, then national fallback
- Checklists for 16 jurisdictions, plus Delaware, whose law takes effect in September 2027
- A free checker that scans a posting for a pay range and benefits wording using pattern
  matching. It is a rough screen, not a compliance decision. It answers "uncertain" where a
  rule is unverified.
- PDF reports, report history, CSV export and email-link sign-in
- Simulated checkout, and emails printed to the server console

The simulated checkout and on-screen sign-in links only exist under `npm run dev`. They
bypass payment and email ownership, so a production build turns them off. Do not expose
the dev server to a network you do not trust.

## Test it

```bash
npm test             # unit tests
npm run lint
npx tsc --noEmit     # run after `npm run dev` or `npm run build` has generated types
npm run build        # downloads Google Fonts, so it needs network access
```

The tests cover wage calculation, fallback order, occupation matching, the posting
checker, rule data, signed tokens, purchase links and the production guards. There are no automated browser tests.

## Optional integrations

The code includes clients for these services. Each one turns on when its keys are set in
`.env`. **They have not been verified against the live services.**

| Key | Turns on |
|---|---|
| `BLS_API_KEY` | OEWS lookups for occupations and areas not already in the database |
| `ONET_USERNAME`, `ONET_PASSWORD` | O*NET occupation search |
| `CAREERONESTOP_USER_ID`, `CAREERONESTOP_API_KEY` | A second wage source used as a cross-check |
| `ANTHROPIC_API_KEY` | Claude re-ranks occupation matches. It never produces wages or legal text. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe checkout and webhook |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email delivery |

Seeded fixture rows take priority over live BLS lookups. To use live data, first delete
the `WageCell` rows whose `source` is `fixture`.

A production build also needs `SESSION_SECRET`, and `/api/cron/warm` needs `CRON_SECRET`.

## Design notes

- **No language model touches the numbers.** Percentiles, fallback and adjustment limits
  are plain, tested code in `src/lib/wage/`.
- **Rules are versioned data.** The state pages, checker and reports all read the same
  `ComplianceRule` rows, and each report records the rule versions it showed.
- **Reports are snapshots.** Each one stores its inputs and a SHA-256 hash. A new range
  gets a new report ID.

## Known limits

- There is no rate limiting on sign-in, search or the checker.
- Any visitor can confirm an occupation match, and that match is then suggested to others.
- The BLS series ID format still needs checking against the live API.
- SQLite is for local use. A hosted version would need Postgres and new migrations.

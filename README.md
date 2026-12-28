# BriefReady

Paste a client's vague website request. BriefReady shows what they **confirmed**, what is **unclear** and what is **missing**, always in their own words. Then it shows how many hours each open question could add, so a freelancer asks the few that matter before quoting.

**Try it: https://briefready-2p4x.vercel.app** (no sign-in)

Built for the HackTheFuture Hackathon, December 2026, by team beluga.

## Run it

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. No key is needed: without an AI model, the built-in rules read the message and the page says so.

To add an AI model, copy `.env.example` to `.env.local` and fill in the lines for one provider: Adaption, the Claude API, or Ollama for a local model.

## How it works

```mermaid
flowchart LR
  A[Client message] --> M[Hide phone numbers and emails]
  M --> S[AI model finds phrases]
  A --> R[Pattern rules find phrases]
  S --> C{Label rules in plain code}
  R --> C
  C --> F[Confirmed]
  C --> U[Unclear]
  D[Website decision list] --> X[Missing]
  F --> Q[Quote Range, ranked questions, brief, checklist]
  U --> Q
  X --> Q
```

1. **Finding.** The AI returns only words copied from the message, a topic and a kind. It can't set a label, add text or suggest hours. The pattern rules always run too.
2. **Checking.** `lib/checks.ts` sets every label. A quote must be in the message. Style words, maybes, approximate numbers and claims that something was "already approved" are never Confirmed. A deadline needs a date, a budget needs an amount, and two different answers cancel each other.
3. **Sizing.** `lib/decisions.ts` adds up the freelancer's own smallest and largest hours for each point. Starter values can be changed. They never appear in the brief or the questions.
4. **Writing.** `lib/brief.ts` builds the brief and checklist from confirmed points. The rest reads "To be confirmed", and anything the freelancer types is marked "Added by you".

If the AI is slow, down or over its limit, the review continues with the rules alone.

## Privacy

Phone numbers and email addresses are hidden in the browser before the message is sent. The server does not store or log messages. The draft is kept in the open browser tab only.

## Tests

```bash
npm test          # rules, range, brief and server
npm run build && npm run e2e
```

The browser tests use Playwright's Chromium (`npx playwright install chromium`), or an installed browser with `BROWSER_CHANNEL=msedge` or `chrome`. Set `BASE_URL` to test a deployed site.

## Limits

- Made for website projects in this version.
- The rules know English and some Hindi written in English letters.
- A matching quote proves what the client wrote, not what they meant. Check the labels before sending anything.

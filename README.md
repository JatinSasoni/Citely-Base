<p align="center">
  <img src="frontend/public/citely-logo-lg.png" alt="Citely" height="64" />
</p>

<p align="center">
  <strong>Answers with a source.</strong><br />
  A multi-tenant AI assistant that answers from your team's own documents and shows the exact passage behind every answer.
</p>

<p align="center">
  <em>Live demo: coming soon at citely.jatinsasoni.in</em>
</p>

<p align="center">
  <img src="docs/screenshots/hero-page.png" alt="Citely home page: Answers with a source, next to the app and its website widget" width="900" />
</p>

---

## What it does

- **Team workspaces.** Each team gets a private workspace with its own documents, members and chat history. Search never crosses into another workspace.
- **Cited answers.** Every answer is grounded in the workspace's documents, with numbered citations that open the exact passage, highlighted. If the documents don't contain the answer, it says so instead of guessing.
- **Agentic retrieval.** The model decides when to search, can search again with a better query, or list the documents, before it answers.
- **Website widget.** Public workspaces can embed the assistant on any website with one `<script>` tag, locked to the sites you allow.
- **Real accounts.** Email and password or Google sign-in, password reset by email, and invitations by email (including for people without an account yet).

## Screenshots

<p align="center">
  <img src="docs/screenshots/chatpage.png" alt="Ask tab: answers with numbered citations and their sources, while the assistant searches the documents" width="900" />
  <br /><em>Ask: every answer cites its sources, and you can watch the assistant search</em>
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/document-processing.png" alt="Documents tab: one file processing, two ready" /></td>
    <td width="50%"><img src="docs/screenshots/widget.png" alt="The Citely widget answering with sources on a sample customer website" /></td>
  </tr>
  <tr>
    <td align="center"><em>Upload PDFs, Markdown or text; they're processed in the background</em></td>
    <td align="center"><em>The website widget, embedded on a sample customer site</em></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/workspace-view.png" alt="Workspaces page: public and private workspaces with roles" /></td>
    <td width="50%" valign="middle">
      <strong>Workspaces</strong><br />
      Each team gets its own workspace, <em>private</em> (team only) or <em>public</em> (can power the website widget), with admin and member roles.
    </td>
  </tr>
</table>

## How it works

```mermaid
flowchart LR
  B[Browser] -->|1. upload directly| S[(S3 storage)]
  B -->|2. confirm| A[Express API]
  A -->|3. enqueue| R[(Redis / BullMQ)]
  R --> W[Worker]
  W -->|download, extract, chunk, embed| O[OpenAI embeddings]
  W -->|bulk insert passages + vectors| P[(Postgres + pgvector)]
  B -->|ask| A
  A -->|agent loop: search tools| P
  A -->|stream answer + citations, SSE| B
```

**Ingestion.** The browser uploads the file straight to S3-compatible storage with a presigned URL, so large files never pass through the API. A BullMQ worker extracts the text, splits it into ~500-token passages with overlap, embeds them in batches and writes them to Postgres with pgvector. Permanent failures (a scanned PDF with no text) stop retrying and show a readable reason.

**Answering.** The chat endpoint runs a small agent loop with OpenAI tool calling (`search_documents`, `list_documents`, up to three rounds). Search is vector similarity scoped to the workspace. Sources are numbered consistently across searches, and the answer streams to the browser over Server-Sent Events.

**Quality is measured, not assumed.** Two eval scripts check retrieval (does the right passage come back?) and answers (an LLM judge with structured output scores grounding, citations and tool use).

## Engineering details

| Area | What's there |
|---|---|
| Multi-tenancy | Every query is scoped by workspace; membership and role (admin / member) are checked in middleware |
| Auth | Short-lived JWT access token in memory, rotating refresh token in an `httpOnly` cookie, Google ID tokens verified server-side, one-time hashed tokens for reset and invites |
| Security | Rate limits backed by Redis (login per IP and per email, register, reset, refresh, invites, widget), `helmet` headers, per-key `frame-ancestors` CSP for the widget, Nginx security headers |
| Widget | Public `pk_` keys bound to allowed origins, monthly usage caps, all limits behind one `getEntitlements()` function, ready for paid plans |
| Background jobs | BullMQ queues for ingestion and email, retries with backoff, `UnrecoverableError` for permanent failures, graceful shutdown |
| Observability | Sentry for the API, worker and web app, configured to send no document content, questions, cookies or headers |
| Quality | TypeScript strict, ESLint, Prettier, typecheck and build in GitHub Actions on every PR |

## Tech stack

**Backend:** Node.js, Express 5, TypeScript, Zod, Prisma 7, PostgreSQL + pgvector, Redis + BullMQ, OpenAI (embeddings and chat), Resend (email), S3-compatible storage

**Frontend:** React 19, Vite, Tailwind CSS v4, TanStack Query, React Router 7

**Infrastructure:** Docker Compose (Postgres, Redis, RustFS storage, API, worker, Nginx), GitHub Actions, Sentry

## Run it locally

You need Docker, Node.js 22+ and an OpenAI API key.

```bash
git clone https://github.com/JatinSasoni/Knowledge-Ops.git
cd Knowledge-Ops
cp .env.example .env            # fill in the keys (see docs/COMMANDS.md)
docker compose up -d --build    # everything, on http://localhost:8080
```

For development with hot reload (API, worker and frontend in separate terminals), the widget test page and the eval scripts, see **[docs/COMMANDS.md](docs/COMMANDS.md)**.

## Project structure

```
backend/
  src/routes, controllers, middleware   HTTP layer
  src/lib/                              agent, tools, retrieval, queues, email, widget, entitlements
  src/ingest/                           extract, chunk, embed, store
  src/eval/                             retrieval and answer evals
  prisma/                               schema and migrations
frontend/
  src/features/                         auth, chat, documents, widget, home
  src/embed/                            the website widget (built separately)
  public/widget.js                      the one-line embed loader
docs/COMMANDS.md                        every command, setup and troubleshooting
```

## Roadmap

- Deployment to `citely.jatinsasoni.in`
- Hybrid search (keyword + vector) and a vector index for large workspaces
- Paid plans for the widget (the entitlements layer is already in place)

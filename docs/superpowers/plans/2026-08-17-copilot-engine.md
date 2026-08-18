# End-to-End Security Copilot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a production-grade, context-aware Security Copilot with real-time SSE streaming, live database security context injection, automated scan execution & browser navigation, and copyable remediation code blocks.

**Architecture:** 
- **Backend**: Dedicated `/api/v1/copilot` FastAPI router + `CopilotService` supporting multi-turn conversation, DB context aggregation (targets, scans, CVEs, findings), LLM tool dispatching (create scan, fetch findings, generate remediation), and SSE token streaming.
- **Frontend**: Upgraded `CopilotDrawer` with real-time SSE reader (`ReadableStream`), interactive action cards (`Launch Scan`, `View CVE`), Markdown code blocks with copy-to-clipboard buttons, and automatic navigation (`router.push`) when scan commands execute.

**Tech Stack:** FastAPI, SQLAlchemy, Server-Sent Events (SSE), AWS Bedrock Claude / Gemini API, Next.js 15, TypeScript, Tailwind CSS, Lucide Icons.

**Spec:** Context-aware security analyst with live workspace execution tools.

## Global Constraints
- Preserves existing role-based access control (`require_write` for scan launches, `require_read` for queries).
- Fallback mock responses when LLM API keys are not present in local dev.
- Client SSE parsing uses standard `fetch` + `ReadableStream` without external heavy dependencies.

---

### Task 1: Backend Security Context & Action Tool Service

**Files:**
- Create: `ptk-backend/app/services/ai/copilot_service.py`
- Test: `ptk-backend/tests/test_copilot_service.py`

**Interfaces:**
- Consumes: `app.models.scan.Scan`, `app.models.vulnerability.Vulnerability`, `app.database.get_db`, `app.config.ai_config`
- Produces: `CopilotService.chat_stream(org_id, user_id, message, history, db)`, `CopilotService.execute_action(org_id, user_id, action_type, params, db)`

- [ ] **Step 1: Write the unit test for Copilot context builder and intent extractor**
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement CopilotService with DB context aggregation, intent parsing (e.g. scan target), and LLM stream generator**
- [ ] **Step 4: Run test to verify it passes**
- [ ] **Step 5: Commit changes**

---

### Task 2: Backend Copilot API Router & SSE Endpoint

**Files:**
- Create: `ptk-backend/app/api/v1/copilot.py`
- Modify: `ptk-backend/app/main.py`
- Test: `ptk-backend/tests/test_copilot_api.py`

**Interfaces:**
- Consumes: `CopilotService`, `app.middleware.auth.get_current_user`, `app.api.deps.OrgContext`
- Produces: `POST /api/v1/copilot/chat` (SSE stream), `POST /api/v1/copilot/action` (run scan & return navigation url)

- [ ] **Step 1: Write integration test for `/api/v1/copilot/chat` SSE stream and action dispatching**
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement `app/api/v1/copilot.py` router and register in `app/main.py`**
- [ ] **Step 4: Run test to verify it passes**
- [ ] **Step 5: Commit changes**

---

### Task 3: Frontend SSE Stream Reader & Navigation Action Handler

**Files:**
- Modify: `ptk-frontend/src/components/shell/CopilotDrawer.tsx`
- Modify: `ptk-frontend/src/components/shell/CopilotMessages.tsx`
- Modify: `ptk-frontend/src/components/shell/copilot-types.ts`

**Interfaces:**
- Consumes: `/api/v1/copilot/chat` SSE endpoint, `useRouter()` from `next/navigation`
- Produces: Live streamed messages in UI, automatic `router.push('/dashboard/scans/[id]')` on scan creation, interactive action badges.

- [ ] **Step 1: Update `copilot-types.ts` to support SSE stream chunks and structured action payloads**
- [ ] **Step 2: Implement SSE stream consumer in `CopilotDrawer.tsx` using `fetch` + `ReadableStream`**
- [ ] **Step 3: Add auto-navigation and interactive action cards in `CopilotMessages.tsx`**
- [ ] **Step 4: Run `npx tsc --noEmit` to verify type safety**
- [ ] **Step 5: Commit changes**

---

### Task 4: End-to-End Verification with Chrome DevTools MCP

**Files:**
- Test across frontend & backend in live browser.

- [ ] **Step 1: Open Copilot in browser at `http://localhost:3000/dashboard`**
- [ ] **Step 2: Prompt Copilot: "Run scan on google.com"**
- [ ] **Step 3: Verify backend creates scan, Copilot responds with stream, and frontend automatically navigates to `/dashboard/scans/[id]`**
- [ ] **Step 4: Ask security question ("What are my open vulnerabilities?") and verify code snippets & triage cards render cleanly**
- [ ] **Step 5: Pull and push changes to origin staging**

# AI Conversation Evidence (`ai-chats/`)

This folder stores genuine, unedited Markdown (`.md`) exports of the AI conversations used while building the **FileSure Company Search** project.

## Index of Exported Conversations

| File | Platform / Tool | Time Span (IST) | Messages | Share Link | Topics Covered |
|---|---|---|---|---|---|
| [`01-antigravity-main-development.md`](./01-antigravity-main-development.md) | Google Antigravity (Gemini desktop editor agent) | 28 Dec 2026 20:30 – 29 Dec 2026 18:15 | 11 User, 24 Assistant (35 total) | Not supported by local Antigravity desktop sessions | Brief analysis, CSV inspection, architecture choice, hybrid search & ranking engine, `Udayan Healthcare Limited` ranking fix, desktop & mobile UI QA fixes, GitHub & Vercel deployment, no-results `"x"` suggestion relevance fix (`437027b`), final docs & submission prep |

### Notes on Integrity & Completeness
- `01-antigravity-main-development.md` was extracted **directly and verbatim** from Antigravity's local conversation transcript (`transcript_full.jsonl`). No user prompts or assistant responses were rewritten, shortened, or fabricated.
- Internal harness system prompts, raw tool-call JSON payloads, and transient background-agent protocol messages are omitted so the file stays readable and free of internal metadata.
- The CSV file attached alongside User Message 4 is preserved in full at [`../public/data/companies.csv`](../public/data/companies.csv) (600 records, 61,117 bytes).
- A secret scan confirmed **0** tokens, API keys, or private credentials appear in the exported Markdown file.

---

## Adding Conversations From Other AI Tools (Manual Step if Used)
If you also discussed this assignment in **ChatGPT**, **Claude.ai**, **Cursor**, or another tool outside this Antigravity session:
1. Export each full conversation as an unedited **`.md`** file (showing all of your own messages in full, not just AI answers).
2. Save them into this folder using clear names (e.g., `02-chatgpt-review.md`, `03-claude-brainstorm.md`).
3. Verify no private magic links, passwords, or API keys appear inside them.
4. Commit and push to `main`:
   ```bash
   git add ai-chats/*.md
   git commit -m "docs: add additional AI chat exports"
   git push origin main
   ```
5. Paste the real public **Share** links (up to 10) from those web platforms into the **Your AI chats** field on `https://careers.filesure.in/project/send`.
   *(Do not invent share links for local desktop sessions that do not provide one.)*

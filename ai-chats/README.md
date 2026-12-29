# AI Conversation Evidence (`ai-chats/`)

## Current Status
**Manual export still required.** No genuine unedited AI conversation Markdown (`.md`) exports are currently saved in this folder.

I did **not** fabricate, summarize, or rewrite any conversation into this folder because FileSure explicitly requires:
- **Unedited** Markdown exports (`.md`, not PDF or screenshots) of every real AI conversation used for this project.
- Your **own full prompts/messages** visible alongside the AI responses.
- Public share links pasted into the submission form (up to 10) where the tool supports them.
- *"Don't ask the AI to write out the chat for you: that is a rewrite, not the chat."*

## What You Need to Add Before Submitting
1. Export your **actual** full conversation(s) from this Antigravity session (and any other AI tool you used, such as ChatGPT, Claude, or Cursor) as unedited **`.md`** files.
2. Save each exported `.md` file directly inside `ai-chats/` using clear descriptive names, for example:
   - `ai-chats/01-antigravity-main-development.md`
   - `ai-chats/02-claude-or-chatgpt-review.md` *(only if you used another tool)*
3. Open every `.md` file and check:
   - It shows **all of your own messages in full** (not just assistant answers).
   - It does **not** accidentally include private magic links, passwords, API keys, or personal secrets.
4. Commit and push the added `.md` files to `main`:
   ```bash
   git add ai-chats/*.md
   git commit -m "docs: add unedited AI chat exports"
   git push origin main
   ```
   *(Because these are documentation files only, the live Vercel app does not need to be redeployed.)*
5. Copy any public share links (if supported by the AI tool you used) into the **Your AI chats** field on `https://careers.filesure.in/project/send`.

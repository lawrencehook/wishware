# The Hollow Bell

## On-screen text

**Every piece of on-screen text must fight for its existence.**

An LLM is literally made of words and will fill every screen with words if allowed to do so. Follow `../AGENTS.md`: prefer world/visual/audio signifiers over text, keep active-play HUD cues to brief action tags, and cut redundant explanations from menus and panels.

## Parallel development

When coordinating a development swarm for this game, include Gemini 4 Neon High as an independent reviewer through the local Antigravity CLI. Give it a focused question about the relevant game code, especially for Firefox performance, rendering or frame pacing. Run the review alongside independent work. This is a coordinator task only. Subagents and reviewers should never start another swarm.

Run `./design/neon-review.ps1` from this game directory. The default task covers Firefox performance. Pass `-Question` for another game-specific review. The script uses plan mode and prints the report to the terminal. Limit context to this game and keep credentials, saves and unrelated workspace content out of prompts. If the CLI or account is unavailable, report that and continue independent work.

Check recommendations against the current source and measure changes where possible. Keep code changes and test execution with the implementing agent. Distinguish browser measurements from estimates and name the browser tested. For visual exploration, use the contact sheet workflow in design/GDD.md.

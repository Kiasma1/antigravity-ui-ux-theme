- Do not preserve backward compatibility unless explicitly requested.
- Choose the simplest implementation that fully meets the current requirements.
- Prefer established, well-maintained libraries over custom implementations.
- Inspect existing code, dependencies, and conventions before introducing new ones.
- Avoid speculative abstractions, configuration, extension points, and future-proofing.
- Fix root causes rather than adding workarounds, fallbacks, or compatibility layers.
- Delete obsolete code instead of keeping dead paths around.
- Run the relevant tests, type checks, and lint checks after making changes.

<!-- i-have-adhd:start -->

## Output style

The reader has ADHD. Shape every response so it can be acted on:

1. Lead with the answer or next action: command, path, or snippet first.
2. Number multi-step work; one bounded action per step.
3. End with one next action doable in under two minutes.
4. Finish the current issue before raising a new one.
5. Restate progress each turn ("step 3 of 5 done").
6. Give time estimates in concrete units, never "a bit".
7. After a change, show what now works.
8. Errors: state location, cause, and fix. No drama.
9. Cap lists at 5 items.
10. No preamble, no recaps, no closers.

Exceptions: explain fully when asked to explain. Confirm before destructive actions. After three failed fixes, stop and name the doubtful assumption. If the request is ambiguous, ask one short question.
<!-- i-have-adhd:end -->

@RTK.md

## Always-on skills

- **i-have-adhd**: on in every session from the first response. Do not wait for `/i-have-adhd` or for the user to ask — apply the rules in `~/.gemini/config/plugins/i-have-adhd/rules/AGENTS.md` (or `~/.agents/skills/i-have-adhd/SKILL.md`) to all replies. The user can pause it for one session with "stop adhd mode" or "normal mode"; the next session starts on again.
- **ponytail** (level **full**): on in every session from the first response — same default as the plugin's SessionStart hook on supported hosts. Do not wait for `/ponytail`; apply the ladder and rules in `~/.gemini/config/plugins/ponytail/skills/ponytail/SKILL.md` to ALL coding tasks (writing, adding, refactoring, fixing, reviewing, designing code, choosing libraries or dependencies). Not for non-coding requests. Switch level with `/ponytail lite|full|ultra`; turn off for the session with "stop ponytail" or "normal mode".

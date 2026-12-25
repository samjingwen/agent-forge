# Short-form Storytelling

The [skill](../../skills/short-form-storytelling/SKILL.md) is one portable editorial workflow for narrated, animated or text-led vertical videos.
It covers idea selection, hooks, story structure, rehooks, scripts, picture direction, captions, endings and learning from results.
It does not connect accounts, generate media on its own, authorize publication or predict popularity.

## Install

```sh
npx skills add samjingwen/agent-forge --skill short-form-storytelling -g
```

Choose one installation approach per agent.
For local development, link the canonical `skills/short-form-storytelling` directory in a stable, trusted checkout into a supported global skill directory instead of keeping an installed copy.
For example, from the primary repository root on macOS or Linux:

```sh
mkdir -p "$HOME/.agents/skills"
ln -s "$PWD/skills/short-form-storytelling" "$HOME/.agents/skills/short-form-storytelling"
```

Check for an existing directory or link before creating one.
OpenCode discovers the global `.agents/skills` directory.
Use the skill identifier `short-form-storytelling` in the prompt.
The link follows local edits and updates when that checkout is synchronized.
It does not fetch remote changes.
Keep experiments on feature branches separate from the trusted installation.
An installation copied by a package manager needs its own update.

## Try it

- "Write three narrated openings and a script about a checkout bug. Show the problem first, follow the clues and replay the fix."
- "Storyboard the moment the second timer stops. Show when the question clears, where the answer appears and how a viewer on mute follows the change."
- "Can a first-time viewer follow this short? Give me a first reading, then locate the earliest confusing cue and suggest one change."
- "Our clip loses people after the first answer. Rewrite just the middle and ending. Keep the technical claim intact."
- "Use these matched results to review our opening style. What should we keep, retest or retire?"

For a complete short, outline the problem, story, solution, proof and conclusion before scripting.
The [hook library](../../skills/short-form-storytelling/references/hooks.md) helps you choose what to show first.
The [format bank](../../skills/short-form-storytelling/references/formats.md) contains 40 ways to structure the whole story.
The [examples](../../skills/short-form-storytelling/references/examples.md) include a fare puzzle with two connected rehooks and a shorter stopping point.
Use the time required to show the evidence within the brief and destination limits.
For storyboards and edits, [screen text and timing](../../skills/short-form-storytelling/references/screen-text.md) separates temporary titles and labels from speech captions and describes how to flag missing footage.
Timing stays provisional until the recording and export can be checked.
The [clarity review](../../skills/short-form-storytelling/references/clarity-review.md) captures the first impression of the opening before the reader sees the answer.
Check the progression and ending separately on the full cut.
It can work from authorized timed text with visual and audio checks explicitly left open.
The host or a person supplies the independent review context; installing the skill alone does not start a service.
Treat a numerical hook score as an editorial aid.
No external creator's performance or private data is bundled.

## Design references

The [Instagram reel writing skill](https://github.com/JakeSchincariol/instagram-agent-skill/tree/d03c56bb598be770c60b201f94237e5d1a4268a6/skills/ig-reel) and [short-form video script skill](https://github.com/social-media-skills/skills/tree/f28cef2b7067ec64e79c9d85421c022c06659e03/skills/short-form-video-script) are examples of coordinating a spoken opening with a timed visual plan.
The [public story loop caption](https://www.instagram.com/reel/Dgh0T2_KxNa/) describes stakes, a central question, a reversal and a rehook.
We use this sequence as an optional writing technique.
The skill makes no claim about addiction, neuroscience or guaranteed retention.
[Theo's Reel on the impossible danger hook](https://www.instagram.com/reel/DdMzOxjunmw/) describes an apparent imminent crash that resolves into a visual illusion.
The [toy train example](../../skills/short-form-storytelling/references/hooks.md#impossible-danger) adapts the idea for a safe demonstration and adds a replay so viewers can check their first impression.
The creator's explanation of audience reactions remains a hypothesis.
[Gump's trial workflow](https://gump.io/trial-reels) illustrates changing an opening and caption together.
Keep the post caption fixed when the question is specifically about the opening.
[Post Mortem](https://github.com/corbinsylk/post-mortem) illustrates matching a retention graph to the edit.
Use authorized evidence and report timing only at the resolution it supports.
The skill is independently written and requires none of these services or packages.

## Improve one source

1. Compare approved work within the same audience and distribution context.
   Keep sensitive data and account-specific lessons in the owner's private project.
2. Use the [evidence guide](../../skills/short-form-storytelling/references/evidence.md) to interpret results.
   The optional `scripts/compare.mjs` helper reads one normalized JSON comparison on standard input.
   Its `improvement` uses the metric's units, with a positive sign for better performance.
   It compares the decimal representations of the parsed numbers on a common integer scale, so 99.90 to 99.91 meets a 0.01 threshold.
   Use ordinary JSON numbers within JavaScript's input precision.
   It writes no files, calls no services and never edits the playbook.
3. Propose a narrowly scoped change to [the shared playbook](../../skills/short-form-storytelling/references/playbook.md).
   Remove unsupported defaults, retain a short reason for each retirement and add a regression case.
   A single high-view post is insufficient evidence for a new global rule.
4. With the owner's authorization, review the diff for privacy, verify the examples, run the tests and follow the repository's normal pull request process.
   Keep the skill directory self-contained.
   Only approved, generalized editorial guidance belongs in public history.

## Verification

Run `npm run test:short-form-storytelling` and `npm run check` from the repository root.
The tests run the installed helper in a detached directory and exercise valid, ambiguous and invalid comparisons.
Use the [behavior cases](../../evals/short-form-storytelling/) to evaluate creative quality separately.
The comparison helper is a conservative review policy; it cannot infer causality, check private assumptions or establish statistical significance.

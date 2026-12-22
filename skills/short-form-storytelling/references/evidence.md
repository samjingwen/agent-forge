# How to learn from published work

Use this guide for results reviews and proposed changes to the [playbook](playbook.md).
The user controls what evidence can be used, retained or made public.
The skill has no background collection, account access or automatic self-editing.

## Before a comparison

1. Write the decision in advance: "For first-time viewers of short tutorials, does showing the error first reduce early skips without losing completions?"
2. Choose the control, the proposed change, one primary metric and a safeguard metric.
   Define the denominator, minimum useful difference, minimum exposure and observation age before seeing results.
   Label any thresholds chosen later as exploratory.
3. Use matched clips on the same platform and account with comparable audiences, distribution modes and time slots.
   Keep the body, duration, cover, post copy and ending fixed for an opening test.
   If changing the spoken line, picture and caption together, attribute the result to that opening as a whole.
4. For weak evidence, plan another comparable test on a new topic.
   Never treat extra variants of the same topic or multiple checkpoints of one post as independent replications.
   Avoid parallel near-duplicate public uploads and automatic winner reposts.
   A platform trial still reaches real viewers and needs separate authorization.

## Read the result

Use only permitted data.
Keep raw data, source links to private work and account-specific findings outside the public skill.
Record an anonymous experiment key, topic, changed element, audience, format, duration, posting context, measurement age, metric definitions, numerator and denominator where available, and possible confounders in a private project note.

### Find the drop

If the user supplies an authorized retention graph, align its time axis with the actual published edit and transcript.
Identify the first meaningful loss and the steepest sustained decline; they can be different moments.
Report the interval the graph supports.
Never infer an exact exit second from total views, average watch time or a coarse screenshot.
Inspect the line, picture, sound and unresolved promise just before the drop.
Offer one plausible cause, one alternative explanation and the smallest edit that would test them.
For example, if a chart replaces a concrete puzzle at second 12, keep the narration fixed and try revealing one chart row at a time.
Compare retention through that same interval on the next matched test.
If no curve is available, give an editorial diagnosis and specify which evidence would confirm it.

### Choose a signal

| Decision | Useful signal | Check before interpreting |
| --- | --- | --- |
| Opening | Early skip rate or retention at a fixed second | Use the same platform definition and time boundary. |
| Rehook | Retention immediately before and after the turn | Match the curve to the actual script; replays can cause spikes. |
| Explanation | Completion rate or average seconds viewed | Compare similar durations and note looping. |
| Usefulness | Shares or saves per 1,000 accounts reached | Use each post's own reach; events can repeat. |
| Action | Confirmed downstream actions per eligible visit | Keep clicks, arrivals and completed actions separate. |

Compare like ages, for example 24 hours for an early read and seven days for a follow-up.
Separate follower and non-follower distribution where possible.
Raw views alone cannot isolate the effect of a hook.
Missing data is unknown; a reported zero is a measurement.
A zero or absent denominator makes a rate unavailable.
Report absolute changes in percentage points for percentages, seconds for watch time and events per 1,000 for normalized counts.
For example, 40% to 35% skips is a five-point improvement; 3 saves at 600 reach and 5 at 1,000 reach both equal 5 per 1,000.

## Decide and revise

Use the following conservative editorial policy unless the user supplies a different one.
It is a repeatability check, not a statistical significance test or proof of causality.

- **Hold:** missing, incomparable, low-exposure or conflicting evidence.
  Name the gap and keep the current practice.
- **Retest:** an encouraging or discouraging result on one topic.
  Specify one follow-up that could falsify the explanation.
- **Prefer or retire:** the same meaningful direction on at least three distinct comparable topics, with no material cost to the safeguard.
  Scope the recommendation to the tested audience and format.
  Repeated losses justify dropping a tactic from active use in that scope; preserve an alternative and the reason.
- **Revise:** a strong opening followed by a drop when the promise should be fulfilled.
  Show the exact line or frame to change and how to test it.
  Correct factual errors, misleading hooks and rights problems immediately regardless of popularity.

Return a short decision record: `pattern ID | scope | evidence and uncertainty | decision | replacement or next test | revisit condition`.
Use a private note for a single account.
For a shared change, propose a sanitized before/after patch to the canonical playbook and related examples.
Require explicit authorization before editing a shared skill or publishing any findings.
Once authorized, update the active instructions, record the rationale and date, test a new brief and a regression case, and use the owner's normal review process.
Keep retired advice out of default recommendations.
Reconsider it only if the audience, format or evidence changes.
If no persistent store is available, return the proposed entry in the response and state that it has not been saved.

## Optional offline check

The same decisions can be made by hand.
For a repeatable calculation with Node.js 22+, run `node scripts/compare.mjs < /path/to/private-comparison.json` from the skill directory.
The helper reads JSON from standard input, reports a recommendation and makes no changes.
Keep the input outside the installed skill.

Supply one matched series per file with one metric, one audience, one duration and one checkpoint.
Use `skip_percent` (lower is better), `completion_percent`, `watch_seconds`, `shares_per_1000` or `saves_per_1000` (higher is better).
Precompute each metric using its actual denominator.
`minimumReach` is an exposure floor applied to both posts, independent of the metric's denominator.
`minimumChange` is in the metric's units.
Use a distinct anonymous topic key for each independent pair.
Mark `matched` true only after checking comparability and `guardrailOK` true only after checking for harm to the safeguard metric.
Missing values can be supplied as `null`.

Synthetic example, with illustrative thresholds:

```json
{
  "metric": "skip_percent",
  "minimumReach": 500,
  "minimumChange": 3,
  "pairs": [
    {"topic":"a","matched":true,"guardrailOK":true,"control":{"reach":600,"value":40},"variant":{"reach":710,"value":35}},
    {"topic":"b","matched":true,"guardrailOK":true,"control":{"reach":880,"value":37},"variant":{"reach":920,"value":33}},
    {"topic":"c","matched":true,"guardrailOK":true,"control":{"reach":610,"value":42},"variant":{"reach":720,"value":39}}
  ]
}
```

The variant improved by 5, 4 and 3 points.
The helper recommends `prefer` for this scope.
It trusts the human assessment of matching, independence and safeguards.
It cannot evaluate the underlying audience allocation, sources or creative quality.

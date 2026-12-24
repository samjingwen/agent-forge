# Worked examples

Timings are estimates.
Use these as demonstrations of structure, then write fresh material for the brief.

## Follow one problem through two rehooks

**Problem:** A rider has three buses to catch and wants the cheaper fare.
**Story:** The day pass looks cheaper until a free transfer changes the count.
**Solution:** Count paid fares and check when the transfer expires.
**Proof:** Reprice the same trip on both sides of the cutoff.
**Conclusion:** Check the connection time before buying a pass.

| Time | Spoken words | Picture and on-screen text | Sound or pause |
| --- | --- | --- | --- |
| 0-8s | Three buses today. Three dollars a ride, or eight for the day. Which would you buy? | Show three tickets beside a pass. Label the fares as an example. | Give time to pick. |
| 8-13s | Three times three is nine. The pass looks a dollar cheaper. | Total the tickets. | Hold the comparison. |
| 13-21s | But do we actually pay three times? The next bus is free within an hour of paying. | Turn over the first ticket to reveal the transfer rule. | Pause on the rule. |
| 21-30s | Pay at eight. Change buses at eight fifty. Ride home at five in the afternoon. | Mark the middle ticket free. | One tap per boarding. |
| 30-34s | Two fares. Six dollars. Keep the two dollars. | Show $6 beside $8. | Hold. |
| 34-40s | What if the connection runs twenty minutes late? | Move only the second boarding to 9:10. | Pause for a new prediction. |
| 40-47s | That's seventy minutes. The transfer expired. Now all three rides cost nine dollars in total. | Change just the middle fare to $3, then update the total. | Hold $9 beside $8. |
| 47-54s | Now the pass wins. Before you buy, check how many rides you'll actually pay for. | Replay the two connection times and the cheaper choice for each. | End on the comparison. |

The first rehook challenges the count of paid rides.
The second tests the condition the viewer just learned.
If the brief only asks how a free transfer works, end after the six-dollar result with the rule.

## One story, three narrated hooks

The viewer is a developer trying to understand a checkout failure.
All three openings lead into the same fictional example.

| Angle | Spoken opening | First visual | On-screen words |
| --- | --- | --- | --- |
| Consequence | "She turned eighteen today. Why was her ticket rejected?" | Birthday candles cut to a refused ticket. | Age 18 / Denied |
| Prediction | "Seventeen fails. Nineteen passes. What happens at eighteen?" | Two green tests bracket an empty row. | 17 / ? / 19 |
| Demonstration | "One missing symbol locked her out. Can you find it?" | A cursor stops at `age > 18`. | Entry rule: 18+ |

Choose the first opening for a general audience because the consequence is clear before any code appears.
Choose the third for viewers who enjoy reading code.
At four seconds, cut to the same ticket and the same line in every version.

| Time | Spoken words | Picture and on-screen text | Sound or pause |
| --- | --- | --- | --- |
| 0-4s | She turned eighteen today. Why was her ticket rejected? | Candles become "18 / Denied". | Scanner buzz |
| 4-8s | The venue says eighteen and up. | Hold on the "18+" sign. | One beat |
| 8-13s | The developer tested seventeen and nineteen. Both tests passed. | Show expected denial and admission with two green checks. | Two clicks |
| 13-17s | So which age did both tests miss? | Reveal the blank row between them. | Give the viewer a second. |
| 17-24s | The code says older than eighteen. Eighteen itself fails. | Trace `18 > 18` to `false`. | Quiet under the explanation |
| 24-29s | Add the equals sign. Now she gets in. | Change to `18 >= 18` and rescan the ticket. | Confirmation chime |
| 29-34s | Test just below, exactly at, and just above the cutoff. | Fill in all three results and hold. | Let the result land. |

Title: "Two green tests and a rejected ticket"

Post copy: "A fictional ticket gate missed the one age that separated two rules. Which boundary case is missing from your tests?"

The line about both tests passing means they matched their expected outcomes.
Only the nineteen-year-old could enter before the fix.

## Rehook a short math explanation

**Opening:** "One fair coin flip for heads, or four rolls of a fair die for at least one six?"

Show the two choices, pause, then mark the coin 50%.
State that the rolls are independent.

**Rehook:** "What if we count only the ways the dice lose?"

Dim the six on each die.
Each miss has probability 5/6, so four misses have probability `(5/6)^4`.
The chance of at least one six is `1 - (5/6)^4`, about 51.8%.
Reveal the narrow win beside the coin.

**Ending:** "Would you still pick the dice with only three rolls?"

Leave the answer visible: about 42.1%, so the coin wins that comparison.
Keep both the spoken phrase "at least one" and the mathematical notation readable.

## Close a story in fifteen seconds

**0-4s:** "You sit down to study. Your hand reaches for your phone."

Show the phone on the desk and the book inside a backpack.

**4-9s:** "Swap their places before you go to bed."

Replay the same camera angle with the book open and the phone packed away.

**9-15s:** "Tomorrow, see what you reach for first."

End on the reaching hand.
The proposed experiment is the payoff; avoid claiming an outcome the viewer has yet to observe.

## Keep a news hook honest

A hypothetical product team reports that an automated check ran twice as fast.
The available data covers only the check.

- Weak opening: "This team doubled its productivity."
- Defensible opening: "The check took half the time. Did the team finish any earlier?"
- First explanation: a run fell from eight minutes to four in the example.
- Rehook: the reviewer spent four additional minutes reading the result.
- Payoff: for sequential work, the four minutes saved were spent on review.
  With overlapping tasks, measure elapsed time separately.

Mark every invented duration as hypothetical, including in the opening frame.
In a real report, identify who measured what, when, and where readers can verify the claim.

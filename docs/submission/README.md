# Bachat Boss final submission kit

Project: **Bachat Boss**. Main track: **Save More Money**.

| Final field       | Public link                                                            |
| ----------------- | ---------------------------------------------------------------------- |
| Live app          | https://bachat-boss-theta.vercel.app/                                  |
| GitHub repository | https://github.com/Vansh-Agrawal-004/Bachat-boss                       |
| Full demo video   | https://drive.google.com/file/d/1Jb5_WNH5nFh_aSzQXUsmdwN7EbswPJUj/view |

## Ready to copy

- [Final form answers](final-submission.md): problem, solution, description, Sarvam products/models, architecture, validation, links and limitations.
- [Judge evaluation guide](judge-guide.md): the exact login and walkthrough, without credentials.
- [Hosted verification](../verification/2026-12-29-hosted-e2e.md): 43 hosted checks plus browser recording, and owner-confirmed email-link sign-in.
- [Architecture HLD](../architecture/HLD.md), [LLD](../architecture/LLD.md) and the repository README cover design and setup.

The private local handoff `.submission-private/final-submission.txt` contains the supplied teammate contact details and the dedicated judge credentials. It is gitignored and owner-readable only. Do not upload it or paste its contents into public GitHub issues or README text. The owner will fill their own registered name/email and submit one final form for the team.

## Demo and links

The existing full walkthrough plays while signed out of Google and is 3 minutes 29 seconds. The supplied final guidelines say about two minutes with no hard limit, so this is the selected final recording. English and Hindi coach segments were observed. The checkpoint clips under `docs/demo/` are historical supplements, not the final demo link.

The repository is public, with README setup steps and the actual model versions. The live production app opens without a Vercel access gate. Judge access was tested using a separate account; private credentials belong only in the organizer's test-account fields. Email-link sign-in was confirmed by the owner after the production redirect settings were corrected.

## Final action

Copy the answers into the organizer's **final submission form**, fill the owner's registered identity, include both human members, and paste the judge credentials into private test-account fields. Submit only once per team and retain confirmation. The public leaderboard update form is not the final submission form. No organizer form, feedback or social post has been sent by the developer.

## Nonblocking maintenance note

Main CI and Vercel passed. The separate Supabase Preview integration reports a duplicate baseline table because the original schema was applied manually. Its migration history needs owner-admin reconciliation; the working production app does not need a schema reset. See [migration history repair](../runbooks/migration-history-repair.md). The available dashboard session was not authenticated for that administrative action.

## Historical material

[Checkpoint 2 answers](checkpoint-2.md), [project brief](project-brief.md), [original recording plan](demo-script.md) and [unsent outreach drafts](outreach-drafts.md) are retained for provenance. Use the final links and model claims above for the actual submission.

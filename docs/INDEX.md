# Docs index

In the order an agent should consult them. Start with `CLAUDE.md` at the repo root (commands, hard rules).

| Doc | Answers |
|---|---|
| `docs/spec.md` | What exactly must the calculation do for tax years 2025 and 2026? The current rules, one text. |
| `docs/architecture.md` | How do engine, build, page and tests fit together? Engine contract, PARAMS layout, page state, test layers, directory map. |
| `docs/decisions.md` | Why is a rule the way it is, and what is still open? Dated choices, newest first. |
| `docs/how-to/add-an-input.md` | How do I add an input field end to end? Checklist, health FSA as the example. |
| `docs/how-to/add-a-year.md` | How do I add or remove a tax year? Checklist. |
| `docs/verification.md` | How sure are we, how was it checked, and what is not checked? |
| `docs/sources.md` | Which official document is behind a source id, and where is it? Id, issuer, title, year, URL, research file. |
| `docs/research/INDEX.md` | Which research file and heading holds the quote for a rule? |
| `docs/research/NN-*.md` | The evidence: quoted official text with URLs. Open one heading at a time, never whole. |
| `docs/export-format.md` | What is in an export file and how does each version stay readable forever? |
| `docs/roadmap.md` | What wider coverage is planned (other filing statuses, New York residents, New York City, Yonkers)? Not built. |

History: `docs/history/spec-amendments.md` is the original rules text with its 12 amendments. Open it only to resolve an "AMENDMENT N" citation in a code comment; it is not current.

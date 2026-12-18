# Docs index

In the order an agent should consult them. Start with `CLAUDE.md` at the repo root (commands, hard rules).

| Doc | Answers |
|---|---|
| `docs/spec.md` | What exactly must the calculation do for tax years 2025 and 2026, for each filing status (joint, single, head of household, separate) and each home (New Jersey, New York State, New York City, Yonkers), including Yonkers jobs, what does the withholding helper (section 16) say to put on each withholding form, how does the optional extra Social Security box (section 17) change the federal balance, how does an employer figure withholding per paycheck (section 19), how is the plan for next year built and worded (section 20, with the 2027 figures of section 18; its result layout in 20.8.8), and what does "Work it out for me" put on new forms, Form W-4 Step 3 up to the child credits the return expects, Form IT-2104 lines 1 and 2 from the form's worksheet and the Form NJ-W4 rate letter from its wage chart included (section 21; evidence `research/39`; NJ-W4 line 4 allowances stay 0, an open question, 21.9 item 14)? The current rules, one text. |
| `docs/architecture.md` | How do engine, build, page and tests fit together? Engine contract, PARAMS layout, page state, test layers, comparison shards, CI workflow, directory map. |
| `docs/decisions.md` | Why is a rule the way it is, and what is still open? Dated choices, newest first. |
| `docs/how-to/add-an-input.md` | How do I add an input field end to end? Checklist, health FSA as the example. |
| `docs/how-to/add-a-year.md` | How do I add or remove a tax year? Checklist, with what adding 2027 taught. |
| `docs/verification.md` | How sure are we, how was it checked, and what is not checked? |
| `docs/sources.md` | Which official document is behind a source id, and where is it? Id, issuer, title, year, URL, research file. |
| `docs/research/INDEX.md` | Which research file and heading holds the quote for a rule? |
| `docs/research/NN-*.md` | The evidence: quoted official text with URLs. Open one heading at a time, never whole. |
| `docs/export-format.md` | What is in an export file and how does each version stay readable forever? |
| `docs/roadmap.md` | What wider coverage is done (filing statuses, New York homes, Yonkers jobs, the withholding helper, the extra Social Security box, the plan for next year with tax year 2027 and employer withholding per paycheck, the button's new forms with the state boxes, the one-screen plan step, New York State tax as a fixed percent of pay from `research/40`, the comparison with this year's forms), and which ideas are not built yet (for example New Jersey NJ-W4 allowances, open until a New Jersey text says what one stands for)? |

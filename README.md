# Expense Approvals

An app for submitting expenses and getting them approved by the right people. Built with Vue 3, TypeScript, Pinia and PrimeVue.

**[Open the live demo](https://ayeshasadiqa415.github.io/expense-approvals/)**

![A manager deciding on an expense that would go over the team's budget](docs/screenshot.png)

## What it does

- **Submit an expense** and see who will have to approve it while you fill in the form.
- **Approve, reject or send back.** The last two need a comment, so the other person knows what to do.
- **Correct and resend** an expense that was sent back.
- **See the budget** left for the team before deciding.
- **Set the policy:** finance chooses from which amounts, and for which categories, more people have to agree.

Use the menu in the sidebar to switch between an employee, a manager, finance and the director. The app runs entirely in the browser with sample data, and changes are kept in local storage.

## Run it

Needs Node.js 22 or newer.

```sh
npm install
npm run dev
```

`npm test` runs the tests, and `npm run build` checks the types and creates a production build.

## How it works

| Folder                        | Contents                                                           |
| ----------------------------- | ------------------------------------------------------------------ |
| `src/domain`                  | Policy, approval steps and budgets as plain functions, without Vue |
| `src/stores`                  | The Pinia store, which checks permissions and saves the data       |
| `src/components`, `src/pages` | The interface                                                      |

**Who approves what.** The line manager always does. Finance and the director join in above their limits. Nobody approves their own expense: if that would happen, their manager steps in. Nobody is asked twice. See [`policy.ts`](src/domain/policy.ts).

**Steps are fixed on submission.** A policy change applies to new expenses and does not alter requests already under way. A corrected expense starts again from the first step, because its contents may have changed. See [`workflow.ts`](src/domain/workflow.ts).

**Money is stored in whole cents,** so that sums stay exact.

**Permissions live in the store and the domain code,** not only in the buttons. There is no server here, so a real product would have to repeat these checks in its backend.

# Roadmap

- [ ] Filipino translations: `src/lib/i18n-fil.ts` is empty, so the EN/FIL toggle still shows English
- [ ] Check every screen in the running app (nothing has been clicked through yet)
- [ ] Tests for the rules in `src/lib/actions.ts` (survey only after completion, scans never change status, public tracker hides content, partners private until approved, blackout dates)
- [ ] Short README and AGENTS.md notes on the /modules and /lib structure

## Shared online/offline demonstration
- [ ] Shared Cloud records and atomic conflict-safe saves for all existing actions.
- [ ] Persistent offline cache/outbox, live updates, visible pending/conflict states.
- [ ] Published-app offline page caching with preview-safe registration.
- [ ] Automated sync tests and two-device/offline browser checks.

## UI and UX refresh
- [ ] Refresh shared layout, phone navigation, and consistent visual controls.
- [ ] Simplify home, sign-in, and booking presentation without changing actions or permissions.
- [ ] Check refreshed screens on desktop and phone; run existing tests.

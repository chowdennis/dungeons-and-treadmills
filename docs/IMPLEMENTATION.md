# Codex build sequence
0. Read all specs; review decision register; scaffold monorepo, lock versions, env example, CI. Gate: clean install and lint.
1. Database migrations, RLS, auth, profiles, pairing. Gate: isolation and pairing tests.
2. Pure game engine and config validation, deterministic RNG harness. Gate: rule unit tests and balance report.
3. Activity ledger, weekly lifecycle, character XP and API transactions. Gate: integration tests.
4. Web companion with responsive screens, parent controls and complete Sunday battle UI. Gate: four synthetic profiles complete onboarding, logging and a full browser battle.
5. Native tvOS SwiftUI app, pairing, focus navigation, battle state and dice animation. Gate: simulator and physical device test; native app mandatory.
6. Seed campaign, AI narrator, fallback, licensed/generated art and audio. Gate: complete victory/defeat/retry flow with AI disabled and enabled.
7. End-to-end tests, family playtest, balance revisions, accessibility, deployment. Gate: parent signoff, private tvOS install, full browser and native battle parity, cross-client recovery, backup/restore.

For each phase ask Codex: Read AGENTS.md and relevant specs. Implement only this phase. List changed files, tests run and results, remaining blockers, and any proposed deviations. Do not deploy without approval. Commit small reversible changes. Initial prompt: “Read MASTER_SPEC.md and AGENTS.md, inspect the design gallery and decision register, then propose Phase 0 plan. Do not implement later phases yet.”

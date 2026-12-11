# Decision register
Confirmed: tactical combat; finite AP; exhausted players watch; no free attacks, combos, boss telegraphs, inventory or permanent death; dice randomness; AI narrator; simple logging; youngest accessible bonuses; official name Dungeons & Treadmills; full browser and native tvOS battle MVP; defeat repeats quest next week; existing Apple signing experience.
Proposed: six classes and numeric abilities; 60–120 AP; age-tier participation criteria; no weight; no physical leaderboard; XP 100/victory and none/defeat; ten-round cap; pass; universal heal/revive; optional prep HP; fixed order; eight bosses; single-target encounters; SwiftUI/Next.js/Supabase/Vercel; pairing; timezone Toronto; visual tokens; audio; cross-platform battle recovery. Review before coding mechanics. Unresolved: exact Apple TV model/OS, distribution method, account access, art/audio licensing, provider budget, adult activity ranges, individual leaderboard preference, campaign tuning. No credentials needed in this package. No production art, working app, compiled binary or verified balance results included.

## First web prototype

Use SQLite for a single-instance development preview while the hosted data model
is pending. Parent access uses email and password. Member access uses a
profile-scoped, one-time 24-hour invite and a revocable 30-day browser session.
Treadmill entries are manual. The provisional weekly AP display awards base AP
plus capped approved-day participation points. Adult range bonuses and Sunday
snapshot persistence are pending.

## Configurable party size

The four-member family is the original playtest group. New guilds choose their
party size during setup, with four preselected and an initial UI range of 1–16.
Each slot has a participation category independent of its roster position.
The range applies to onboarding. Combat balance by party size still needs design
and playtesting.

## First playable battle

The lobby uses roster order and offers preparation before the first turn.
The Goblin King has 105 HP per hero, preserving the proposed 420 HP at four
heroes. Balance across party sizes is provisional. Practice has a separate
weekly battle and uses a copy of current AP; Sunday starts use Toronto time.
This encounter does not yet award XP or advance the campaign.

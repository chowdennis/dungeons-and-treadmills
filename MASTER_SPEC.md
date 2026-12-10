# Dungeons & Treadmills
## Master game design and implementation specification v0.2
A private cooperative fantasy RPG for families and small groups, powered by weekday activity and played together on Sunday in a browser or on native Apple TV. Numeric rules, visual direction and stack are proposals; the requirements below are confirmed unless marked otherwise.

## Confirmed product requirements
- Configurable party size with parent-managed profiles. The original playtest family has four members.
- Monday–Saturday: log duration, average speed and average incline; accumulate individual AP. Sunday: prepare and fight together using finite AP. No free actions; exhausted players watch. Tactical turn-based combat with dice randomness; boss acts without announcing intentions. No ability combinations. Characters can become unconscious but never die permanently.
- Defeat simply repeats the same quest next week. Victory advances campaign. XP and unlocked abilities persist; AP resets weekly. No inventory, equipment management, shops or crafting.
- Younger child has most accessible bonuses; older child and adults have progressively more demanding reward criteria, without incentivizing children to increase exercise intensity or duration. Same AP ceiling for all is proposed.
- Full Sunday battle experience on both website and native Apple TV is mandatory in MVP; shared-screen gameplay. User has existing Apple signing and private distribution experience. Web companion for weekday activities. AI Dungeon Master with consistent personality.

## Proposed experience
A warm, cinematic storybook fantasy world, ancient gold, midnight blue, painterly environments, readable typography. Sunday is a 20–30 minute target, not a hard time limit. One shared Siri Remote, passed between players. Browser battles are a first-class MVP feature, with keyboard, mouse and touch support. Both clients use the same authoritative game engine and persistent battle state.

## Specification index
- [AP economy](docs/AP_ECONOMY.md)
- [Character classes and progression](docs/CHARACTERS.md)
- [Combat rulebook](docs/COMBAT.md)
- [Campaign and bosses](docs/CAMPAIGN.md)
- [Dungeon Master](docs/DUNGEON_MASTER.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Web application](docs/WEB.md)
- [Native tvOS](docs/TVOS.md)
- [Architecture and data](docs/ARCHITECTURE.md)
- [API contracts](docs/API.md)
- [Tests and balancing](docs/TESTS.md)
- [Implementation plan](docs/IMPLEMENTATION.md)
- [Decision register](docs/DECISIONS.md)

## Visual references
Open [visual gallery](design/gallery.html) in a browser. Original SVG interface concepts are included; they are layout/style references, not finished game art.

## MVP completion
A family can set its party size, create heroes, log activities, earn AP, play a complete battle on both the website and native tvOS, lose and retry or win and progress, and retain XP. Parent controls, secure access, persistence, recovery, dice animations, audio controls and fallback narration work. No real-world exercise is required to test the game. See test plan for gates.

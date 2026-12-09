# API contracts (proposed)
JSON HTTPS, authenticated family scope, ISO timestamps, UUID identifiers. Errors {code,message}; 401 unauthenticated, 403 unauthorized, 409 stale version, 422 invalid action, 429 rate limit. No private activity fields in TV payloads.

| Method/path | Request | Response |
|---|---|---|
|GET /api/me|none|family, profiles, permissions|
|POST /api/heroes|profileId,name,class,ancestry,portrait|hero|
|POST /api/activities|profileId,date,durationMinutes,speed,unit,incline,clientKey|activity,apBalance|
|GET /api/weeks/current|none|week, quest, AP balances|
|POST /api/pair/start|none|code, pollToken, expiry|
|POST /api/pair/approve|code|approved|
|POST /api/pair/poll|pollToken|pending or deviceToken|
|POST /api/battles|weekId,actionId|battle state|
|GET /api/battles/:id|none|state,version,events|
|POST /api/battles/:id/actions|actionId,expectedVersion,type,actorId,abilityId,targetId|state,version,event|
|POST /api/parent/pause|paused|campaign status|

Action types: set_order, start_prep, prep_hp, start_combat, ability, pass, boss_turn (server only), abandon (parent). Server validates phase, actor, cost, target and version; duplicate action ID returns original committed result. Boss turn automatically committed after last player turn, not callable by arbitrary client. Pair code expires in 5 minutes, one use; poll token high entropy. Device token revocable. Add parent correction/approval endpoints and history pagination before web signoff. Contract schemas generated and shared with Swift Codable models during implementation.

Battle endpoints are mandatory for both browser and native clients. Return identical authoritative gameplay state for equivalent permissions; use the same version and idempotency rules across clients. Proposed cross-client resume uses GET battle state and event history, with no new battle or duplicate AP debit.

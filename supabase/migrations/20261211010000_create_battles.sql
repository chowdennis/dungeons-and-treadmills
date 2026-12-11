CREATE TABLE guild.battles (
  id uuid PRIMARY KEY,
  family_id text NOT NULL REFERENCES guild.families(id),
  week date NOT NULL,
  practice boolean NOT NULL,
  version integer NOT NULL DEFAULT 0,
  state jsonb NOT NULL,
  UNIQUE (family_id, week, practice)
);

CREATE TABLE guild.battle_actions (
  battle_id uuid NOT NULL REFERENCES guild.battles(id),
  action_id uuid NOT NULL,
  PRIMARY KEY (battle_id, action_id)
);

GRANT SELECT, INSERT, UPDATE ON guild.battles TO guild_runtime;
GRANT SELECT, INSERT ON guild.battle_actions TO guild_runtime;

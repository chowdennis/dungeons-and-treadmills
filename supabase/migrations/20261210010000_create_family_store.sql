CREATE SCHEMA guild;
REVOKE ALL ON SCHEMA guild FROM PUBLIC;

CREATE TABLE guild.families (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  password text NOT NULL
);

CREATE TABLE guild.profiles (
  id text PRIMARY KEY,
  family_id text NOT NULL REFERENCES guild.families(id),
  name text NOT NULL,
  tier integer NOT NULL CHECK (tier BETWEEN 0 AND 3),
  position integer NOT NULL CHECK (position >= 0),
  hero text,
  class text,
  ancestry text,
  portrait text,
  UNIQUE (family_id, position),
  UNIQUE (family_id, id)
);

CREATE TABLE guild.sessions (
  token text PRIMARY KEY,
  family_id text NOT NULL REFERENCES guild.families(id),
  profile_id text,
  expires bigint NOT NULL,
  FOREIGN KEY (family_id, profile_id) REFERENCES guild.profiles(family_id, id)
);
CREATE INDEX ON guild.sessions (profile_id);

CREATE TABLE guild.invites (
  token text PRIMARY KEY,
  profile_id text UNIQUE NOT NULL REFERENCES guild.profiles(id),
  expires bigint NOT NULL
);

CREATE TABLE guild.activities (
  id text PRIMARY KEY,
  profile_id text NOT NULL REFERENCES guild.profiles(id),
  day date NOT NULL,
  minutes double precision NOT NULL CHECK (minutes > 0),
  speed double precision NOT NULL CHECK (speed >= 0),
  unit text NOT NULL CHECK (unit IN ('km/h', 'mph')),
  incline double precision NOT NULL CHECK (incline >= 0),
  approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON guild.activities (profile_id, day DESC, created_at DESC);

CREATE ROLE guild_runtime NOLOGIN;
GRANT USAGE ON SCHEMA guild TO guild_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA guild TO guild_runtime;

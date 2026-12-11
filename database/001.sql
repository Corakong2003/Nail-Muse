-- One owner per local database. No public projection in v0.4.
CREATE TABLE space (
 id TEXT PRIMARY KEY, revision INTEGER NOT NULL, state TEXT NOT NULL,
 site TEXT NOT NULL, previous TEXT, visibility TEXT NOT NULL DEFAULT 'private'
 CHECK(visibility='private')
);
CREATE TABLE changes (
 revision INTEGER PRIMARY KEY, at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 actor TEXT NOT NULL, fields TEXT NOT NULL
);
CREATE TABLE checkpoints (
 revision INTEGER PRIMARY KEY, state TEXT NOT NULL, site TEXT NOT NULL
);
PRAGMA user_version=1;

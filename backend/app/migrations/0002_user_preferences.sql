CREATE TABLE IF NOT EXISTS user_preferences (
  user_id VARCHAR PRIMARY KEY,
  locale VARCHAR NOT NULL,
  CONSTRAINT user_preferences_locale_check
    CHECK (locale IN ('en-US', 'es-ES', 'ja-JP'))
);

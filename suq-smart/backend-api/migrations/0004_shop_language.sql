ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS language VARCHAR(2) NOT NULL DEFAULT 'am'
  CHECK (language IN ('am', 'om', 'ti', 'en'));

-- Leftover stock set to 0 when a session ends. Its own migration: a new enum value
-- cannot be used inside the transaction that adds it.
ALTER TYPE "movement_type" ADD VALUE 'clear';

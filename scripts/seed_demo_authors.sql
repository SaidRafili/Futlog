-- Optional: four demo users
INSERT INTO users (handle, display_name, bio, is_author) VALUES
  ('saidrafili', 'Said Rafili', 'I am a football fan who is keen to analyze each segment of football based on 90 minutes of time we are left with', TRUE),
  ('nora.wells', 'Nora Wells', 'Writes about pressing, shape and the small details that decide matches.', TRUE),
  ('tomasreyes', 'Tomas Reyes', 'Covers youth football and the scouting stories behind tomorrow’s stars.', TRUE),
  ('anakowal',   'Ana Kowal',   'Tactics analyst. Believes every full-back deserves a heat map.', TRUE)
ON CONFLICT (handle) DO NOTHING;

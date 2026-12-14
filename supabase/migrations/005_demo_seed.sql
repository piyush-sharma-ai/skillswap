-- 005_demo_seed.sql
-- Idempotent workspace bootstrap and explicit demo workspace reset functions.

CREATE OR REPLACE FUNCTION public._seed_workspace_data(p_workspace_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_now timestamptz := now();
  v_offer_created timestamptz := v_now - interval '7 days';
  v_tomorrow_11am timestamptz := date_trunc('day', v_now + interval '1 day') + interval '11 hours';

  -- Member IDs
  m_rahul uuid;
  m_priya uuid;
  m_arjun uuid;
  m_ananya uuid;
  m_rohan uuid;

  -- Offer IDs (14 offers)
  o1 uuid; o2 uuid; o3 uuid; o4 uuid; o5 uuid; o6 uuid; o7 uuid;
  o8 uuid; o9 uuid; o10 uuid; o11 uuid; o12 uuid; o13 uuid; o14 uuid;

  -- Highlighted slot IDs for seeded bookings
  s_1_1 uuid;
  s_1_2 uuid;
  s_11_1 uuid;
  s_12_1 uuid;

  -- Seeded booking IDs
  b1 uuid;
  b2 uuid;
  b3 uuid;
  b4 uuid;
BEGIN
  -- 1. Insert 5 fictional demo members
  INSERT INTO public.demo_members (workspace_id, member_key, name, role, bio, avatar, starting_credits, created_at)
  VALUES
    (p_workspace_id, 'mem-rahul', 'Rahul Sharma', 'CS Junior · Programming Enthusiast', 'Builds Python automation tools, solves DSA challenges, and mentors beginners in clean coding.', 'RS', 10, v_now)
  RETURNING id INTO m_rahul;

  INSERT INTO public.demo_members (workspace_id, member_key, name, role, bio, avatar, starting_credits, created_at)
  VALUES
    (p_workspace_id, 'mem-priya', 'Priya Verma', 'Product Design · UI/UX Designer', 'Designs accessible web interfaces in Figma, Tailwind design systems, and interactive prototypes.', 'PV', 10, v_now)
  RETURNING id INTO m_priya;

  INSERT INTO public.demo_members (workspace_id, member_key, name, role, bio, avatar, starting_credits, created_at)
  VALUES
    (p_workspace_id, 'mem-arjun', 'Arjun Singh', 'Applied Math · Quantitative Mentor', 'Makes linear algebra, calculus, and statistical probability intuitive through visual intuition.', 'AS', 10, v_now)
  RETURNING id INTO m_arjun;

  INSERT INTO public.demo_members (workspace_id, member_key, name, role, bio, avatar, starting_credits, created_at)
  VALUES
    (p_workspace_id, 'mem-ananya', 'Ananya Gupta', 'Linguistics · Language & Speaking Coach', 'Teaches conversational French, public speaking frameworks, and structured pitch storytelling.', 'AG', 10, v_now)
  RETURNING id INTO m_ananya;

  INSERT INTO public.demo_members (workspace_id, member_key, name, role, bio, avatar, starting_credits, created_at)
  VALUES
    (p_workspace_id, 'mem-rohan', 'Rohan Mehta', 'Acoustic Music · Visual Storyteller', 'Plays fingerstyle acoustic guitar, composes lo-fi tracks, and shoots portrait photography.', 'RM', 10, v_now)
  RETURNING id INTO m_rohan;

  -- 2. Initialize wallet_accounts (10 credits) + one initial_grant ledger entry per member
  INSERT INTO public.wallet_accounts (workspace_id, member_id, balance, updated_at)
  VALUES
    (p_workspace_id, m_rahul, 10, v_now),
    (p_workspace_id, m_priya, 10, v_now),
    (p_workspace_id, m_arjun, 10, v_now),
    (p_workspace_id, m_ananya, 10, v_now),
    (p_workspace_id, m_rohan, 10, v_now);

  INSERT INTO public.wallet_transactions (workspace_id, member_id, booking_id, tx_code, type, amount, description, idempotency_key, created_at)
  VALUES
    (p_workspace_id, m_rahul, NULL, 'TX-INIT01', 'initial_grant', 10, 'Initial 10-credit welcome grant for Rahul Sharma', 'initial_grant:' || m_rahul::text, v_offer_created),
    (p_workspace_id, m_priya, NULL, 'TX-INIT02', 'initial_grant', 10, 'Initial 10-credit welcome grant for Priya Verma', 'initial_grant:' || m_priya::text, v_offer_created),
    (p_workspace_id, m_arjun, NULL, 'TX-INIT03', 'initial_grant', 10, 'Initial 10-credit welcome grant for Arjun Singh', 'initial_grant:' || m_arjun::text, v_offer_created),
    (p_workspace_id, m_ananya, NULL, 'TX-INIT04', 'initial_grant', 10, 'Initial 10-credit welcome grant for Ananya Gupta', 'initial_grant:' || m_ananya::text, v_offer_created),
    (p_workspace_id, m_rohan, NULL, 'TX-INIT05', 'initial_grant', 10, 'Initial 10-credit welcome grant for Rohan Mehta', 'initial_grant:' || m_rohan::text, v_offer_created);

  -- 3. Insert 14 fictional skill offers
  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_rahul, 'off-1', 'Python Problem Solving & Clean Code', 'Master Pythonic patterns, recursion, hash maps, and debugging strategies with live coding exercises.', 'Programming', 'Beginner', 60, 3, v_offer_created, v_offer_created)
  RETURNING id INTO o1;

  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_priya, 'off-2', 'React + TypeScript Component Architecture', 'Learn how to structure scalable React apps, strict TypeScript props, custom hooks, and state separation.', 'Web Development', 'Intermediate', 60, 3, v_offer_created, v_offer_created)
  RETURNING id INTO o2;

  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_priya, 'off-3', 'Figma Auto-Layout & Design Systems', 'Build responsive UI cards, reusable component variants, and token-driven color palettes from scratch.', 'Design', 'Beginner', 60, 3, v_offer_created, v_offer_created)
  RETURNING id INTO o3;

  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_arjun, 'off-4', 'Linear Algebra Visualized for ML', 'Understand eigenvalues, matrix transformations, and vector spaces intuitively for machine learning.', 'Mathematics', 'Intermediate', 60, 4, v_offer_created, v_offer_created)
  RETURNING id INTO o4;

  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_arjun, 'off-5', 'Probability & Bayes Theorem Crash Course', 'Solve conditional probability problems step-by-step with real-world exam and interview examples.', 'Mathematics', 'Beginner', 30, 2, v_offer_created, v_offer_created)
  RETURNING id INTO o5;

  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_ananya, 'off-6', 'Conversational French for Beginners', 'Practice everyday French greetings, pronunciation, cafe dialogues, and essential travel vocabulary.', 'Languages', 'Beginner', 30, 2, v_offer_created, v_offer_created)
  RETURNING id INTO o6;

  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_ananya, 'off-7', 'Public Speaking & Confident Pitching', 'Structure compelling 3-minute product demos, tame stage nerves, and master vocal pacing.', 'Communication', 'Intermediate', 30, 2, v_offer_created, v_offer_created)
  RETURNING id INTO o7;

  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_rahul, 'off-8', 'Data Structures & Graph Algorithms Deep Dive', 'Tackle BFS, DFS, Dijkstra, and dynamic programming patterns used in technical coding rounds.', 'Programming', 'Advanced', 60, 5, v_offer_created, v_offer_created)
  RETURNING id INTO o8;

  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_arjun, 'off-9', 'Pandas & Exploratory Data Analysis', 'Clean messy CSV datasets, aggregate metrics, and uncover visual trends using Python and Pandas.', 'Data Science', 'Intermediate', 60, 5, v_offer_created, v_offer_created)
  RETURNING id INTO o9;

  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_ananya, 'off-10', 'Startup Lean Canvas & Product Validation', 'Turn rough campus project ideas into testable value propositions, user interviews, and MVP scopes.', 'Business', 'Beginner', 30, 1, v_offer_created, v_offer_created)
  RETURNING id INTO o10;

  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_rohan, 'off-11', 'Portrait Photography & Natural Lighting', 'Compose balanced frames, work with golden-hour light, and color-grade portraits without expensive gear.', 'Photography', 'Beginner', 30, 2, v_offer_created, v_offer_created)
  RETURNING id INTO o11;

  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_rohan, 'off-12', 'Acoustic Guitar Fingerpicking Essentials', 'Learn thumb-independence patterns, clean chord transitions, and play your first acoustic arrangement.', 'Music', 'Beginner', 30, 2, v_offer_created, v_offer_created)
  RETURNING id INTO o12;

  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_priya, 'off-13', 'CSS Grid, Flexbox & Responsive Mastery', 'Eliminate horizontal overflow forever with fluid layouts, clamp typography, and mobile-first breakpoints.', 'Web Development', 'Beginner', 30, 1, v_offer_created, v_offer_created)
  RETURNING id INTO o13;

  INSERT INTO public.offers (workspace_id, mentor_id, offer_key, title, description, category, level, duration, credit_cost, created_at, updated_at)
  VALUES (p_workspace_id, m_rohan, 'off-14', 'Music Theory & Chord Progressions for Beginners', 'Decode scales, intervals, and why certain chord progressions feel uplifting or cinematic.', 'Music', 'Intermediate', 60, 3, v_offer_created, v_offer_created)
  RETURNING id INTO o14;

  -- 4. Insert initial showcase peer ratings into offer_seed_ratings
  INSERT INTO public.offer_seed_ratings (workspace_id, offer_id, learner_id, score, comment, created_at)
  VALUES
    (p_workspace_id, o1, m_priya, 5, 'Super clear explanations!', v_offer_created),
    (p_workspace_id, o1, m_ananya, 5, NULL, v_offer_created),
    (p_workspace_id, o1, m_rohan, 4, NULL, v_offer_created),
    (p_workspace_id, o2, m_rahul, 5, NULL, v_offer_created),
    (p_workspace_id, o2, m_arjun, 5, NULL, v_offer_created),
    (p_workspace_id, o3, m_ananya, 5, NULL, v_offer_created),
    (p_workspace_id, o3, m_rohan, 4, NULL, v_offer_created),
    (p_workspace_id, o3, m_arjun, 5, NULL, v_offer_created),
    (p_workspace_id, o4, m_rahul, 5, NULL, v_offer_created),
    (p_workspace_id, o4, m_priya, 4, NULL, v_offer_created),
    (p_workspace_id, o5, m_ananya, 4, NULL, v_offer_created),
    (p_workspace_id, o5, m_rohan, 5, NULL, v_offer_created),
    (p_workspace_id, o6, m_priya, 5, NULL, v_offer_created),
    (p_workspace_id, o6, m_rahul, 4, NULL, v_offer_created),
    (p_workspace_id, o7, m_arjun, 5, NULL, v_offer_created),
    (p_workspace_id, o7, m_rohan, 5, NULL, v_offer_created),
    (p_workspace_id, o8, m_arjun, 5, NULL, v_offer_created),
    (p_workspace_id, o8, m_priya, 5, NULL, v_offer_created),
    (p_workspace_id, o9, m_rahul, 4, NULL, v_offer_created),
    (p_workspace_id, o9, m_ananya, 5, NULL, v_offer_created),
    (p_workspace_id, o10, m_rahul, 4, NULL, v_offer_created),
    (p_workspace_id, o10, m_priya, 4, NULL, v_offer_created),
    (p_workspace_id, o11, m_priya, 5, NULL, v_offer_created),
    (p_workspace_id, o12, m_ananya, 5, NULL, v_offer_created),
    (p_workspace_id, o12, m_rahul, 4, NULL, v_offer_created),
    (p_workspace_id, o13, m_rohan, 5, NULL, v_offer_created),
    (p_workspace_id, o13, m_ananya, 5, NULL, v_offer_created),
    (p_workspace_id, o14, m_arjun, 3, NULL, v_offer_created),
    (p_workspace_id, o14, m_priya, 4, NULL, v_offer_created);

  -- 5. Insert 45 time slots over the next 7 days (plus historical slots for seeded demos)
  INSERT INTO public.time_slots (workspace_id, offer_id, slot_key, start_time, end_time, status, created_at)
  VALUES (p_workspace_id, o1, 'slt-1-1', v_now - interval '2 hours', v_now - interval '1 hour', 'booked', v_now)
  RETURNING id INTO s_1_1;

  INSERT INTO public.time_slots (workspace_id, offer_id, slot_key, start_time, end_time, status, created_at)
  VALUES (p_workspace_id, o1, 'slt-1-2', v_now + interval '4 hours', v_now + interval '5 hours', 'booked', v_now)
  RETURNING id INTO s_1_2;

  INSERT INTO public.time_slots (workspace_id, offer_id, slot_key, start_time, end_time, status, created_at)
  VALUES (p_workspace_id, o11, 'slt-11-1', v_now - interval '48 hours', v_now - interval '47 hours 30 minutes', 'booked', v_now)
  RETURNING id INTO s_11_1;

  INSERT INTO public.time_slots (workspace_id, offer_id, slot_key, start_time, end_time, status, created_at)
  VALUES (p_workspace_id, o12, 'slt-12-1', v_now + interval '2 days 2 hours', v_now + interval '2 days 2 hours 30 minutes', 'booked', v_now)
  RETURNING id INTO s_12_1;

  INSERT INTO public.time_slots (workspace_id, offer_id, slot_key, start_time, end_time, status, created_at)
  VALUES
    -- off-1 remaining open slots
    (p_workspace_id, o1, 'slt-1-3', v_now + interval '1 day 2 hours', v_now + interval '1 day 3 hours', 'available', v_now),
    (p_workspace_id, o1, 'slt-1-4', v_now + interval '2 days 3 hours', v_now + interval '2 days 4 hours', 'available', v_now),
    (p_workspace_id, o1, 'slt-1-5', v_now + interval '4 days 1 hour', v_now + interval '4 days 2 hours', 'available', v_now),

    -- off-2 (Priya, 60m, 3 credits)
    (p_workspace_id, o2, 'slt-2-1', v_now + interval '75 minutes', v_now + interval '135 minutes', 'available', v_now),
    (p_workspace_id, o2, 'slt-2-2', v_now + interval '5 hours', v_now + interval '6 hours', 'available', v_now),
    (p_workspace_id, o2, 'slt-2-3', v_tomorrow_11am, v_tomorrow_11am + interval '60 minutes', 'available', v_now),
    (p_workspace_id, o2, 'slt-2-4', v_now + interval '3 days 2 hours', v_now + interval '3 days 3 hours', 'available', v_now),

    -- off-3 (Priya, 60m, 3 credits)
    (p_workspace_id, o3, 'slt-3-1', v_now + interval '90 minutes', v_now + interval '150 minutes', 'available', v_now),
    (p_workspace_id, o3, 'slt-3-2', v_tomorrow_11am, v_tomorrow_11am + interval '60 minutes', 'available', v_now),
    (p_workspace_id, o3, 'slt-3-3', v_now + interval '2 days 5 hours', v_now + interval '2 days 6 hours', 'available', v_now),
    (p_workspace_id, o3, 'slt-3-4', v_now + interval '5 days 2 hours', v_now + interval '5 days 3 hours', 'available', v_now),

    -- off-4 (Arjun, 60m, 4 credits)
    (p_workspace_id, o4, 'slt-4-1', v_now + interval '6 hours', v_now + interval '7 hours', 'available', v_now),
    (p_workspace_id, o4, 'slt-4-2', v_now + interval '2 days 1 hour', v_now + interval '2 days 2 hours', 'available', v_now),
    (p_workspace_id, o4, 'slt-4-3', v_now + interval '4 days 4 hours', v_now + interval '4 days 5 hours', 'available', v_now),

    -- off-5 (Arjun, 30m, 2 credits)
    (p_workspace_id, o5, 'slt-5-1', v_now + interval '80 minutes', v_now + interval '110 minutes', 'available', v_now),
    (p_workspace_id, o5, 'slt-5-2', v_tomorrow_11am, v_tomorrow_11am + interval '30 minutes', 'available', v_now),
    (p_workspace_id, o5, 'slt-5-3', v_now + interval '3 days 3 hours', v_now + interval '3 days 3 hours 30 minutes', 'available', v_now),
    (p_workspace_id, o5, 'slt-5-4', v_now + interval '6 days 1 hour', v_now + interval '6 days 1 hour 30 minutes', 'available', v_now),

    -- off-6 (Ananya, 30m, 2 credits)
    (p_workspace_id, o6, 'slt-6-1', v_now + interval '3 hours', v_now + interval '3 hours 30 minutes', 'available', v_now),
    (p_workspace_id, o6, 'slt-6-2', v_now + interval '1 day 5 hours', v_now + interval '1 day 5 hours 30 minutes', 'available', v_now),
    (p_workspace_id, o6, 'slt-6-3', v_now + interval '4 days 2 hours', v_now + interval '4 days 2 hours 30 minutes', 'available', v_now),

    -- off-7 (Ananya, 30m, 2 credits)
    (p_workspace_id, o7, 'slt-7-1', v_now + interval '8 hours', v_now + interval '8 hours 30 minutes', 'available', v_now),
    (p_workspace_id, o7, 'slt-7-2', v_now + interval '2 days 4 hours', v_now + interval '2 days 4 hours 30 minutes', 'available', v_now),
    (p_workspace_id, o7, 'slt-7-3', v_now + interval '5 days 3 hours', v_now + interval '5 days 3 hours 30 minutes', 'available', v_now),

    -- off-8 (Rahul, 60m, 5 credits)
    (p_workspace_id, o8, 'slt-8-1', v_now + interval '1 day 6 hours', v_now + interval '1 day 7 hours', 'available', v_now),
    (p_workspace_id, o8, 'slt-8-2', v_now + interval '3 days 4 hours', v_now + interval '3 days 5 hours', 'available', v_now),
    (p_workspace_id, o8, 'slt-8-3', v_now + interval '6 days 2 hours', v_now + interval '6 days 3 hours', 'available', v_now),

    -- off-9 (Arjun, 60m, 5 credits)
    (p_workspace_id, o9, 'slt-9-1', v_now + interval '1 day 7 hours', v_now + interval '1 day 8 hours', 'available', v_now),
    (p_workspace_id, o9, 'slt-9-2', v_now + interval '3 days 5 hours', v_now + interval '3 days 6 hours', 'available', v_now),
    (p_workspace_id, o9, 'slt-9-3', v_now + interval '5 days 6 hours', v_now + interval '5 days 7 hours', 'available', v_now),

    -- off-10 (Ananya, 30m, 1 credit)
    (p_workspace_id, o10, 'slt-10-1', v_now + interval '5 hours 30 minutes', v_now + interval '6 hours', 'available', v_now),
    (p_workspace_id, o10, 'slt-10-2', v_now + interval '2 days 6 hours', v_now + interval '2 days 6 hours 30 minutes', 'available', v_now),
    (p_workspace_id, o10, 'slt-10-3', v_now + interval '6 days 4 hours', v_now + interval '6 days 4 hours 30 minutes', 'available', v_now),

    -- off-11 remaining open slots
    (p_workspace_id, o11, 'slt-11-2', v_now + interval '1 day 4 hours', v_now + interval '1 day 4 hours 30 minutes', 'available', v_now),
    (p_workspace_id, o11, 'slt-11-3', v_now + interval '3 days 6 hours', v_now + interval '3 days 6 hours 30 minutes', 'available', v_now),

    -- off-13 (Priya, 30m, 1 credit)
    (p_workspace_id, o13, 'slt-13-1', v_now + interval '9 hours', v_now + interval '9 hours 30 minutes', 'available', v_now),
    (p_workspace_id, o13, 'slt-13-2', v_now + interval '2 days 7 hours', v_now + interval '2 days 7 hours 30 minutes', 'available', v_now),
    (p_workspace_id, o13, 'slt-13-3', v_now + interval '5 days 4 hours', v_now + interval '5 days 4 hours 30 minutes', 'available', v_now),

    -- off-14 (Rohan, 60m, 3 credits)
    (p_workspace_id, o14, 'slt-14-1', v_now + interval '1 day 8 hours', v_now + interval '1 day 9 hours', 'available', v_now),
    (p_workspace_id, o14, 'slt-14-2', v_now + interval '4 days 5 hours', v_now + interval '4 days 6 hours', 'available', v_now),
    (p_workspace_id, o14, 'slt-14-3', v_now + interval '6 days 5 hours', v_now + interval '6 days 6 hours', 'available', v_now);

  -- 6. Insert 4 seed bookings matching original demo state
  INSERT INTO public.bookings (workspace_id, offer_id, slot_id, learner_id, mentor_id, booking_code, start_time, end_time, credit_cost, status, idempotency_key, created_at)
  VALUES (p_workspace_id, o1, s_1_1, m_arjun, m_rahul, 'BK-SEED01', v_now - interval '2 hours', v_now - interval '1 hour', 3, 'Booked', 'seed:BK-SEED01', v_now - interval '26 hours')
  RETURNING id INTO b1;

  INSERT INTO public.bookings (workspace_id, offer_id, slot_id, learner_id, mentor_id, booking_code, start_time, end_time, credit_cost, status, idempotency_key, created_at)
  VALUES (p_workspace_id, o1, s_1_2, m_rohan, m_rahul, 'BK-SEED02', v_now + interval '4 hours', v_now + interval '5 hours', 3, 'Booked', 'seed:BK-SEED02', v_now - interval '3 hours')
  RETURNING id INTO b2;

  INSERT INTO public.bookings (workspace_id, offer_id, slot_id, learner_id, mentor_id, booking_code, start_time, end_time, credit_cost, status, idempotency_key, created_at, completed_at)
  VALUES (p_workspace_id, o11, s_11_1, m_ananya, m_rohan, 'BK-SEED03', v_now - interval '48 hours', v_now - interval '47 hours 30 minutes', 2, 'Completed', 'seed:BK-SEED03', v_now - interval '72 hours', v_now - interval '47 hours')
  RETURNING id INTO b3;

  INSERT INTO public.bookings (workspace_id, offer_id, slot_id, learner_id, mentor_id, booking_code, start_time, end_time, credit_cost, status, idempotency_key, created_at)
  VALUES (p_workspace_id, o12, s_12_1, m_ananya, m_rohan, 'BK-SEED04', v_now + interval '2 days 2 hours', v_now + interval '2 days 2 hours 30 minutes', 2, 'Booked', 'seed:BK-SEED04', v_now - interval '5 hours')
  RETURNING id INTO b4;

  -- 7. Insert matching ledger entries for seeded bookings
  INSERT INTO public.wallet_transactions (workspace_id, member_id, booking_id, tx_code, type, amount, description, idempotency_key, created_at)
  VALUES
    (p_workspace_id, m_arjun, b1, 'TX-SEED01', 'booking', -3, 'Booked "Python Problem Solving & Clean Code" with Rahul Sharma', 'booking:' || b1::text, v_now - interval '26 hours'),
    (p_workspace_id, m_rohan, b2, 'TX-SEED02', 'booking', -3, 'Booked "Python Problem Solving & Clean Code" with Rahul Sharma', 'booking:' || b2::text, v_now - interval '3 hours'),
    (p_workspace_id, m_ananya, b3, 'TX-SEED03', 'booking', -2, 'Booked "Portrait Photography & Natural Lighting" with Rohan Mehta', 'booking:' || b3::text, v_now - interval '72 hours'),
    (p_workspace_id, m_rohan, b3, 'TX-SEED04', 'earning', 2, 'Earned credits for teaching "Portrait Photography & Natural Lighting"', 'earning:' || b3::text, v_now - interval '47 hours'),
    (p_workspace_id, m_ananya, b4, 'TX-SEED05', 'booking', -2, 'Booked "Acoustic Guitar Fingerpicking Essentials" with Rohan Mehta', 'booking:' || b4::text, v_now - interval '5 hours');

  -- 8. Synchronize cached wallet_accounts balances directly from ledger sums
  UPDATE public.wallet_accounts wa
  SET balance = sub.ledger_sum,
      updated_at = v_now
  FROM (
    SELECT wt.member_id, COALESCE(SUM(wt.amount), 0)::integer AS ledger_sum
    FROM public.wallet_transactions wt
    WHERE wt.workspace_id = p_workspace_id
    GROUP BY wt.member_id
  ) sub
  WHERE wa.workspace_id = p_workspace_id
    AND wa.member_id = sub.member_id;

  -- 9. Default active demo member selection to Rahul Sharma
  UPDATE public.workspaces
  SET active_member_id = m_rahul,
      updated_at = v_now
  WHERE id = p_workspace_id;
END;
$$;

-- ============================================================================
-- RPC: BOOTSTRAP DEMO WORKSPACE (IDEMPOTENT)
-- Creates workspace if absent and seeds demo members, offers, slots, wallets once.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.bootstrap_demo_workspace()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_uid uuid;
  v_workspace_id uuid;
  v_member_count integer;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  INSERT INTO public.workspaces (owner_id)
  VALUES (v_uid)
  ON CONFLICT (owner_id) DO NOTHING;

  SELECT w.id
  INTO v_workspace_id
  FROM public.workspaces w
  WHERE w.owner_id = v_uid
  FOR UPDATE;

  SELECT COUNT(*)::integer
  INTO v_member_count
  FROM public.demo_members dm
  WHERE dm.workspace_id = v_workspace_id;

  IF v_member_count > 0 THEN
    RETURN jsonb_build_object(
      'success', true,
      'workspace_id', v_workspace_id,
      'initialized', false
    );
  END IF;

  PERFORM public._seed_workspace_data(v_workspace_id);

  RETURN jsonb_build_object(
    'success', true,
    'workspace_id', v_workspace_id,
    'initialized', true
  );
END;
$$;

-- ============================================================================
-- RPC: RESET DEMO WORKSPACE
-- Resets ONLY the authenticated visitor's workspace back to original demo state.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.reset_demo_workspace()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_workspace_id uuid;
BEGIN
  v_workspace_id := public._require_owned_workspace_id();

  -- Lock workspace row to prevent concurrent mutations during reset
  PERFORM 1
  FROM public.workspaces w
  WHERE w.id = v_workspace_id
  FOR UPDATE;

  UPDATE public.workspaces
  SET active_member_id = NULL
  WHERE id = v_workspace_id;

  -- Temporarily authorize ledger cleanup inside this transaction only
  PERFORM set_config('app.resetting_workspace', 'on', true);

  DELETE FROM public.ratings WHERE workspace_id = v_workspace_id;
  DELETE FROM public.offer_seed_ratings WHERE workspace_id = v_workspace_id;
  DELETE FROM public.wallet_transactions WHERE workspace_id = v_workspace_id;
  DELETE FROM public.bookings WHERE workspace_id = v_workspace_id;
  DELETE FROM public.time_slots WHERE workspace_id = v_workspace_id;
  DELETE FROM public.offers WHERE workspace_id = v_workspace_id;
  DELETE FROM public.wallet_accounts WHERE workspace_id = v_workspace_id;
  DELETE FROM public.demo_members WHERE workspace_id = v_workspace_id;

  PERFORM set_config('app.resetting_workspace', 'off', true);

  PERFORM public._seed_workspace_data(v_workspace_id);

  RETURN jsonb_build_object(
    'success', true,
    'workspace_id', v_workspace_id,
    'message', 'All members, offers, slots, bookings, and credit ledgers have been reset.'
  );
END;
$$;

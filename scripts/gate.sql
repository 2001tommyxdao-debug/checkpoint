-- Checkpoint launch gate.
-- One query, four numbers. Excluded rows filtered out.
--
--   landed        = at least reached the landing page
--   first_card    = at least saw a decision card
--   finished      = at least rendered a plan
--   said_yes      = tapped "Yes, I would" on the plan page
--
-- Run against the service role.

SELECT
  count(*) FILTER (WHERE max_step >= 1) AS landed,
  count(*) FILTER (WHERE max_step >= 6) AS first_card,
  count(*) FILTER (WHERE max_step >= 8) AS finished,
  count(*) FILTER (WHERE would_use_for_real) AS said_yes
FROM public.runs
WHERE NOT is_excluded;

-- Cost ledger: real (non-simulated) spend only.
SELECT
  count(*) FILTER (WHERE NOT simulated) AS real_calls,
  count(*) FILTER (WHERE simulated) AS simulated_calls,
  coalesce(sum(cost_micros) FILTER (WHERE NOT simulated), 0) AS real_micros
FROM public.cost_samples;
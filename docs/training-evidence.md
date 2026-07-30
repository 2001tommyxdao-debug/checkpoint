# Training programming, what the evidence actually says

Researched 2026-07-29 against current literature. This is the spec the Get Moving
kit should be rebuilt on. It is general fitness education, not medical advice.

## Two owner assumptions the evidence contradicts

**"Cardio over lifting when the goal is losing weight."** Not supported, and it
is the most consequential myth in this category. A 2025 network meta-analysis in
Frontiers in Nutrition (62 RCTs, 4,429 participants) ranked caloric restriction
alone at **-1.66 SMD vs control for lean mass** — significant muscle loss. Diet
drives fat loss; resistance training decides whether what you lose is fat or
muscle. Cardio is an energy-expenditure and cardiovascular-health tool, not the
primary fat-loss lever. In a deficit: keep the load heavy, cut volume if
anything, never cut load.

**"Follow push/pull/legs."** PPL is popular, not optimal. Volume-equated split
comparisons show no meaningful hypertrophy difference between splits. Run at
three days a week PPL gives 1x per muscle per week and is actively worse than
full body; it is a six-day split wearing a three-day costume. At six days it is
genuinely the right answer.

Split is not a primary variable. **Weekly volume per muscle group is.** Pelland
et al., Sports Medicine 2026 (67 studies, 2,058 participants): volume to
hypertrophy, posterior probability of a positive slope 100%; frequency to
hypertrophy, compatible with negligible once volume is equated. Frequency does
drive strength.

## Split by days available

| Days | Split | Freq/muscle |
| --- | --- | --- |
| 2 | Full body A/B | 2x |
| 3 | Full body A/B/C | 3x |
| 4 | **Upper/Lower x2** | 2x — best evidence-to-effort ratio, the default |
| 5 | U/L/Push/Pull/Legs | 2x |
| 6 | PPL x2 | 2x |

Never ship a template whose default frequency is 1x per muscle per week.

## Volume, counted fractionally

Direct sets count 1.0, indirect 0.5 (a row is 1.0 back, 0.5 biceps). ACSM's 2026
position stand references ~10 sets per muscle per week. Pelland shows returns
continue past that with diminishing returns and no identified plateau.

- Fat loss: 8-12 sets, maintain rather than chase
- Muscle gain: start 10-12, progress to 18-20, **20-22 is a ceiling not a target**
- General fitness: 4-8 sets, 2x/week full body

## Goal prescriptions

**Fat loss.** Deficit 300-500 kcal/day. Protein 1.8-2.2 g/kg. Resistance is
primary. Cardio 150-300 min/week LISS, HIIT optional and capped at 2/week
because it competes for recovery. 8-10k steps matters more than either.

**Muscle gain.** Surplus 200-400 kcal/day. Protein 1.6-2.2 g/kg. Compounds 5-10
reps, accessories 8-15, isolation 12-20. RIR 0-3. Rest 2-3 min compounds. Retain
60-120 min/week low-intensity non-impact cardio.

**General fitness.** 2x30 min lifts plus a daily walk is a legitimate program.
Strength-training mortality benefit **peaks at 30-60 min/week** — more is not
better for longevity. Worth telling users out loud.

## Concurrent training

Less scary than the 2010s consensus. Running interferes, cycling largely does
not. Interference is worst for power and explosive strength, least real for
hypertrophy. Lift first, then cardio: ~6.9% weighted mean difference in
lower-body dynamic strength versus the reverse order. No cardio within 6h before
a lower-body session.

## Exercise selection

The strongest signal available is **tension in the lengthened position**:

- Overhead triceps extension produced ~1.4x the growth of pushdowns (Maeo 2023)
- Seated leg curl ~55% more hamstring growth than lying (hip flexed = lengthened)
- Full ROM trivially better overall, but partials at long muscle lengths matched
  or beat full ROM

Calves are the one genuine must-do-two case: standing loads gastrocnemius (knee
extended), seated loads soleus (knee flexed), and soleus is about half the mass.

**EMG does not predict growth.** Hip thrust wins EMG, RDL wins growth. Cite
longitudinal trials, never activation studies.

Equipment tiers should be first-class: A full gym, B dumbbells and bands, C
bodyweight. Note that **bodyweight is not the accessible tier** — push-ups and
pull-ups scale with bodyweight and are often the hardest option for a larger or
deconditioned user. Machines are the accessible tier.

## Progression

Beginner: linear load progression, +2.5kg upper / +5kg lower when all sets hit
target reps; deload 10% after two failed sessions; graduate a lift to double
progression after three resets.

Everything else: double progression. Hit the top of the rep range on every set
at RIR<=2, add the smallest increment, reset reps to the bottom.

Honest caveat: RPE/RIR autoregulation is **mixed, not settled**. A 2022 SR/MA
restricted to trained individuals found no advantage over standard progression.
Use RIR as the communication layer because users understand "two reps left"
better than "77.5% of a max they have never tested", and double progression as
the mechanical layer. Do not market autoregulation as proven superior.

## What the kit must not assume

Nearly every meta-analysis cited here is ~79% male, mean age ~25. ACSM's own
authors note the position stand covers healthy adults and excludes roughly 40%
of the adult population.

Do not assume: a gym, barbell competency, the ability to get on and off the
floor, symmetric ability, absence of pregnancy or postpartum status, absence of
hypertension or CVD, or that weight loss is a safe goal to encourage. Eating
disorder history means never push a deficit and never gamify weight loss.

Injury flags must persist to the profile and filter every future program, not
just today's. Every exercise needs `alternatives[]` and `contraindication_tags[]`
and substitution must be one tap.

**The pain rule.** Under 3/10 during the set, settles by morning, not worsening:
proceed and monitor. Over 4/10, persists past 24h, or trending worse: reduce
range or load and substitute the pattern. No improvement after 2-4 weeks:
refer out.

**Stop and refer, never train around:** chest pain or jaw/arm discomfort on
exertion, syncope, loss of bowel or bladder control or saddle anesthesia (cauda
equina, a same-day emergency), progressive limb weakness, night pain unrelieved
by position change, unexplained weight loss, joint locking or giving way.

For chronic non-specific low back pain the default is **modify and keep
training**, not rest: posterior-chain work over 12-16 weeks is a recommended
treatment and global guidelines converge on therapeutic exercise as first line.

## Do not ship these

Muscle confusion. Toning versus bulking rep ranges. Spot reduction. The
fat-burning zone. "Cardio kills gains." Training to failure every set. Soreness
as a progress metric. "You must hit 20 sets." Free weights being superior to
machines. Periodization being required. The anabolic window. Fasted cardio.
Women needing lighter weights and more cardio.

Full source list is in the session transcript; the load-bearing ones are Pelland
et al. Sports Medicine 2026, the ACSM 2026 position stand, Refalo et al. 2024 on
proximity to failure, and the Frontiers in Nutrition 2025 caloric-restriction
network meta-analysis.

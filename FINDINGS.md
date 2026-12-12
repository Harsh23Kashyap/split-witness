# Split Witness

A finite application study of consensus halving for non-additive monotone preferences, following Definition 10 of Hollender, Manurangsi, Meka and Suksompong (2025).

## What the 96 instances showed

| Method | Sum of required removal counts | Cases above exact deletion optimum |
|---|---:|---:|
| Singleton proxy |105|31|
| Full-utility gap |72|2|
| Exact deletion oracle |70|0|
| Bounded repair |73|3|

Repair strictly reduced c in 28 cases relative to singleton balancing, tied 68 and lost 0. Its non-increasing c is guaranteed by the accepted-move rule, so that property is not an empirical discovery. Relative to the stronger full-utility-gap control, repair won 2 cases, tied 91 and lost 3. It is not consistently better than that control. It accepted 149 moves and made 9,098 neighborhood score lookups; these are saved-table lookups, not value-oracle complexity or runtime speedup claims.

The empirical result is that singleton sums can miss the removal-based criterion, even when the preferences are fully specified and monotone. Balancing actual utility gaps works well here but misses the exact removal optimum in 2 cases. These are 96 authored examples, not a population benchmark or a new general theorem. The oracle's optimality follows from exhaustive enumeration by construction.

## What a witness means

For each agent and each of the two bundles, retain the smallest number of items whose hypothetical removal brings that bundle's residual value down to the other bundle's value or below. Take the maximum across all eight agent/direction comparisons. The removal subsets can differ between agents; there is no single shared physical deletion set, disposal action or transfer of goods. The application displays every witness and its residual inequality.

A low removal count does not imply high welfare. For complementary utilities, an allocation may give both bundles little value while satisfying a fairness criterion. This application therefore shows both utilities as well as c, and makes no efficiency/welfare guarantee.

## Scope and paper connection

The 14-page paper proves an existence bound using topological consensus division, distance functions and randomized rounding. It expressly leaves efficient algorithms open. Our program does not implement that topological construction, prove a tighter bound, or resolve that open question. It implements the paper's finite fair-division definition and explores how allocation objectives differ.

The 96 instances are the full frozen grid of 8/10/12 items, four utility families and 8 seeds, with four agents each. Coverage, capped-additive, complementary-pair and mixed functions are authored from hashed parameters. Every table entry was checked against its defining parameters and all tables were checked for monotonicity. These are not elicited preferences. Fair division only needs monotone utilities here; the raw utility tables are not asserted to be 1-Lipschitz, and the discrepancy theorem's numerical bound is not applied directly to their value gaps.

Both baselines search all unordered allocations exactly for their respective objectives. Repair is a conventional bounded neighborhood search starting at the singleton allocation; it considers single moves and cross-bundle swaps using the complete tables. The exact deletion oracle searches all allocations for the actual removal objective. The project extends the paper with a small-instance counterexample finder, saved certificate review and manual allocation/export. It does not invent a new allocation algorithm.

## Evidence

Protocol, inputs, native C++ solver and independent Python checker froze at 8c7bdb3, with analytic controls recorded at 7d28aaf before main measurements. Equal additive, one-item and complementary controls returned expected removal optima 0, 1, 0. The original native run and fresh run are identical for all 384 policy allocations and every repair path.

The independent checker uses direct residual-subset enumeration rather than the native solver's deletion-envelope recurrence. It confirmed every minimum count, all 3,072 minimal witnesses, all 384 policy choices including exact tie breaks, and all repair steps/lookups. The public browser certificate engine is separately checked against those saved policy certificates. All first evidence and source hashes are preserved.

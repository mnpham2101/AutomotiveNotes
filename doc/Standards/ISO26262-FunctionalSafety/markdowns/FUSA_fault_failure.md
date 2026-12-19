# Fault and Failure Terminology — ISO 26262-1:2018, Clause 3

---

## Fault vs Failure

* **Fault** (ISO 26262-1:2018, Clause 3.54) — an *abnormal condition* that can cause an element or item to fail.
  Permanent, intermittent, and transient faults (including soft errors) all count.
* **Failure** (ISO 26262-1:2018, Clause 3.50) — the *termination of the ability of an element to perform a function
  as required*, **caused by a fault manifesting**. Can be permanent or transient.

---

## Random Hardware Failure

ISO 26262-1:2018, Clause 3.118 — a failure that can occur *unpredictably* during the lifetime of a hardware element
and follows a probability distribution (so its rate can be predicted with reasonable accuracy,
Note 1). The corresponding **random hardware fault** (ISO 26262-1:2018, Clause 3.119) is a hardware fault with a
probabilistic distribution.

---

## Cascading Failure

ISO 26262-1:2018, Clause 3.17 — a failure of one element, resulting from a root cause inside or outside that element, that then *causes* a failure of another element (same or different item).
- Cascading failures are a type of **dependent failure** (ISO 26262-1:2018, Clause 3.29, Note 2).
- They can be a root cause of a **common cause failure** (ISO 26262-1:2018, Clause 3.17, Note 1).

---

## Systematic Failure

* **Systematic failure** (ISO 26262-1:2018, Clause 3.164) — a failure related in a *deterministic* way to a certain
  cause, that can only be eliminated by changing the design, the manufacturing process, operational
  procedures, documentation, or other relevant factors.
* **Systematic fault** (ISO 26262-1:2018, Clause 3.165) — the fault whose failure manifests deterministically and can
  only be *prevented* by process or design measures (not by adding more hardware margin, since it
  isn't random).

---

## Common Cause Failure vs Common Mode Failure vs Dependent Failure

* **Dependent failures** (ISO 26262-1:2018, Clause 3.29) — failures that are *not statistically independent*.
    + The probability of them occurring together is not the product of their individual probabilities.
    + Umbrella term; includes both common cause failures and cascading failures (ISO 26262-1:2018, Clause 3.29, Note 2).
* **Common cause failure (CCF)** (ISO 26262-1:2018, Clause 3.18) — failure of *two or more* elements resulting directly from a *single* specific event or root cause, internal or external to all of them.
    + CCFs are dependent failures that are *not* cascading failures (ISO 26262-1:2018, Clause 3.18, Note 1).
* **Common mode failure (CMF)** (ISO 26262-1:2018, Clause 3.19) — the special case of a CCF where the multiple elements fail *in the same manner* (ISO 26262-1:2018, Clause 3.19, Note 1).
    + Example 1: two temperature sensors cross-checking each other both drift in the same direction by less than the 5 °C threshold — the mismatch is never detected (ISO 26262-1:2018, Clause 3.19, Example 1).
    + Example 2: a CPU lockstep pair where both cores fail identically so the cycle-by-cycle comparison never flags it (ISO 26262-1:2018, Clause 3.19, Example 2).
* Whether a given dependent failure counts as "cascading" or "common cause" can depend on the hierarchical structure and temporal behaviour of the elements involved (ISO 26262-1:2018, Clause 3.29, Notes 3–4).

---

## Dual-Point Fault / Dual-Point Failure

* **Dual-point failure** (ISO 26262-1:2018, Clause 3.38) — a failure resulting from the combination of *two independent* hardware faults that *directly* violates a safety goal.
    + Multiple-point failure of order 2 (ISO 26262-1:2018, Clause 3.38, Note 1).
    + Typical case: one fault hits the safety-related element; a second independent fault hits the safety mechanism meant to catch the first one (ISO 26262-1:2018, Clause 3.38, Note 2).
* **Dual-point fault** (ISO 26262-1:2018, Clause 3.39) — an individual fault that, combined with another independent fault, *leads to* a dual-point failure.
    + Can only be identified retroactively after the dual-point failure itself has been identified (e.g. via fault-tree cut-set analysis, ISO 26262-1:2018, Clause 3.39, Note 1).

---

## Residual Fault

ISO 26262-1:2018, Clause 3.125 — the *portion* of a random hardware fault that, by itself, violates a safety goal and is *not* controlled by any safety mechanism.
- Presumes the safety mechanism covers only part of the fault space (ISO 26262-1:2018, Clause 3.125, Note 1).
- Example: if a safety-relevant fault set has 60 % diagnostic coverage, the uncovered 40 % are residual faults (ISO 26262-1:2018, Clause 3.125, Example).

* The safety mechanism covers only part of the fault space; the uncovered portion is what constitutes the residual fault (ISO 26262-1:2018, Clause 3.125, Note 1 and Example).

---

## Single-Point Fault / Single-Point Failure

* **Single-point fault** (ISO 26262-1:2018, Clause 3.156) — a hardware fault in an element that *directly* violates a
  safety goal, where **no** fault in that element is covered by *any* safety mechanism.
* **Single-point failure** (ISO 26262-1:2018, Clause 3.155) — the failure that results from a single-point fault.
* Key distinction from residual fault: if even one safety mechanism exists for that hardware element (e.g. a watchdog on a microcontroller), none of that element's faults are single-point faults anymore (ISO 26262-1:2018, Clause 3.156, Note 2).
    + At best they become residual faults (partially covered) or are fully covered.

---

## Multiple-Point Fault / Multiple-Point Failure

* **Multiple-point failure** (ISO 26262-1:2018, Clause 3.96) — a failure resulting from the combination of *several* independent hardware faults that directly violates a safety goal.
    + Dual-point failure is the order-2 special case.
* **Multiple-point fault** (ISO 26262-1:2018, Clause 3.97) — an individual fault that, combined with other independent faults, *if undetected and not perceived*, could lead to a multiple-point failure.
    + Only recognizable after the fact via cut-set analysis, like the dual-point fault (ISO 26262-1:2018, Clause 3.97, Note 1).

---

## Safe Fault / Detected Fault / Latent Fault

* **Safe fault** (ISO 26262-1:2018, Clause 3.130) — a fault whose occurrence will not meaningfully raise the probability of violating a safety goal.
    + Single-point faults, residual faults, and dual-point faults can *never* be safe faults (ISO 26262-1:2018, Clause 3.130, Note 2).
    + Multiple-point faults of order higher than 2 can be treated as safe unless the safety concept says otherwise (ISO 26262-1:2018, Clause 3.130, Note 3).
* **Detected fault** (ISO 26262-1:2018, Clause 3.31) — a fault whose presence a safety mechanism catches within a prescribed time.
    + Compare **perceived fault** (ISO 26262-1:2018, Clause 3.108): a fault noticed *indirectly* through the vehicle behaving differently, rather than via a safety mechanism.
* **Latent fault** (ISO 26262-1:2018, Clause 3.85) — a multiple-point fault caught by *neither* a safety mechanism *nor* the driver within the multiple-point fault detection time interval.
    + The "silently waiting for a second fault" case: the first fault has occurred but goes unnoticed, leaving the system one more fault away from a safety goal violation.

---

## Time Intervals (FTTI / FHTI / EOTI)

* **Fault tolerant time interval (FTTI)** (ISO 26262-1:2018, Clause 3.61) — the *minimum* time-span from a fault occurring in the item to the possible occurrence of a hazardous event, if safety mechanisms are **not** activated.
    + This is the deadline the safety mechanism must beat.
* **Fault handling time interval (FHTI)** (ISO 26262-1:2018, Clause 3.56) — fault detection time interval (FDTI) + fault reaction time interval (FRTI).
    + Measures how long the safety mechanism itself takes to detect and react to the fault.
* **Emergency operation time interval (EOTI)** (ISO 26262-1:2018, Clause 3.44) — the time-span during which emergency operation is maintained before finally transitioning to the safe state.
    + Emergency operation: a reduced-function holding state used when a safe state cannot be reached directly or in time (ISO 26262-1:2018, Clause 3.43).
* A fault is considered "timely covered" (ISO 26262-1:2018, Clause 3.61, Note 4) if one of three things happens
  within the FTTI:
  - the item stays in a safe state;
  - the item transitions directly to a safe state; or
  - the item transitions to emergency operation — for this third scenario the safety mechanism must
    both detect and react to the fault **and** hold emergency operation long enough to still reach
    the safe state before the FTTI deadline, i.e. **FHTI + EOTI ≤ FTTI**.

---

## Conclusion — Fault/Failure vs Hazard

The terms in this document describe what goes wrong *inside* an element or item. They are
internal conditions and events. A **hazard** is different: it describes the potential for harm
at the *vehicle level*, caused by the item's malfunctioning behaviour reaching the outside world.

The causal chain that connects them is:

> **Fault** (internal defect) → **Failure** (function no longer performed as required) →
> **Malfunctioning behaviour** (observable at vehicle level) → **Hazard** (potential source of harm)
> → **Hazardous event** (hazard combined with an operational situation) →
> potential violation of a **Safety Goal**

A fault and a failure are root causes. A hazard is a consequence visible from outside the item.
This is why ISO 26262 defines faults and failures in Part 1 (vocabulary) but analyses hazards
through a separate process — Hazard Analysis and Risk Assessment (HARA) — defined in
ISO 26262-3:2018, Clause 6.

For the full hazard definition, ASIL classification, and HARA process, see
[FUSA_hazard.md](FUSA_hazard.md).

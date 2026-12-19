# Functional Safety Concept — ISO 26262-3:2018, Clause 7

---

## Introduction

The Functional Safety Concept (FSC) is the third and final sub-phase of the
**Concept Phase** (ISO 26262-3:2018, Clause 7):

* Follows HARA (Clause 6), which produces the safety goals and ASILs.
* Derives functional safety requirements (FSRs) from those safety goals.
* Allocates FSRs to architectural elements of the item.
* Specifies the warning and degradation strategy.

For the HARA process that produces the safety goals, see
[FUSA_HARA.md](FUSA_HARA.md).

![The Concept Phase — Item Definition → HARA → Functional Safety Concept](../assets/part3-concept-phase-flow.svg)

**Table of Contents:**

- [Terminology](#terminology-iso-26262-12018-clause-3) — FSR, TSR, safety measure, safety mechanism, safe state, freedom from interference.
- [Functional Safety Concept](#functional-safety-concept-iso-26262-32018-clause-7) — FSR derivation, allocation, verification and other detailed concepts of Clause 7.
- [FSC Workflow](#fsc-workflow-iso-26262-32018-clause-7) — objectives, inputs, requirements and work products of Clause 7.
- [Conclusion](#conclusion--where-the-fsc-sits-in-the-safety-lifecycle) — downstream phases that receive FSC outputs.

## Terminology (ISO 26262-1:2018, Clause 3)

* **Functional safety concept** (ISO 26262-1:2018, Clause 3.68) — the specification of
  functional safety requirements and their allocation to architectural elements of the item,
  needed to achieve the safety goals.

* **Functional safety requirement (FSR)** (ISO 26262-1:2018, Clause 3.69) — an implementation-independent safety requirement or safety measure derived from a safety goal, carrying an ASIL.

* **Technical safety concept** (ISO 26262-1:2018, Clause 3.167) — the system-level
  refinement of the functional safety concept: TSRs plus their allocation to system elements
  with rationale.

* **Technical safety requirement (TSR)** (ISO 26262-1:2018, Clause 3.168) — the
  implementation-oriented safety requirement derived from an FSR, specifying design-level
  behaviour for a specific hardware or software element.

* **Safety measure** (ISO 26262-1:2018, Clause 3.141) — any activity or technical solution
  that avoids or controls systematic failures, or detects, controls, or mitigates the effects
  of random hardware failures.

* **Safety mechanism** (ISO 26262-1:2018, Clause 3.142) — the narrower, purely technical case of a safety measure.
    + An E/E or other technology solution that detects and mitigates/tolerates faults, or controls/avoids failures.
    + Maintains intended functionality or achieves/maintains a safe state.

* **Safe state** (ISO 26262-1:2018, Clause 3.131) — an operating mode that, in the case of
  a failure, carries no unreasonable risk.

* **Warning and degradation strategy** (ISO 26262-1:2018, Clause 3.183) — the specification of how the driver is warned of reduced functionality and how that reduced functionality is delivered on the way to the safe state.
    + Ties together: safe-state definition, degradation, and (if applicable) emergency operation and its tolerance time interval.

* **Safety-related element** (ISO 26262-1:2018, Clause 3.144) — an element that has the potential to contribute to violating *or* achieving a safety goal (Note 1: fail-safe elements are safety-related if they can contribute to at least one safety goal).

* **Safety-related function** (ISO 26262-1:2018, Clause 3.145) — a function that has the
  potential to contribute to violating or achieving a safety goal.

* **Freedom from interference** (ISO 26262-1:2018, Clause 3.65) — the absence of cascading
  failures between elements, ensuring that a failure in one element does not propagate and
  cause a failure in another safety-related element.

---

## Functional Safety Concept (ISO 26262-3:2018, Clause 7)

### General (ISO 26262-3:2018, Clause 7.2)

The functional safety concept contains the safety measures (including safety mechanisms)
that get implemented in the item's architectural elements and written up as FSRs:

* Preliminary architectural assumptions are permitted — the architecture does not need
  to be finalised before the FSC can proceed (ISO 26262-3:2018, Clause 7.2).
* FSRs are specified according to ISO 26262-8:2018, Clause 6 — hierarchical structure,
  attributes, and traceability rules for all safety requirements.

---

### Derivation of FSRs (ISO 26262-3:2018, Clause 7.4.2)

FSRs are derived from the safety goals, taking the system architectural design into
account (ISO 26262-3:2018, Clause 7.4.2.1):

* At least one FSR is required per safety goal.
* One FSR may satisfy several goals simultaneously (ISO 26262-3:2018, Clause 7.4.2.2).

Where applicable, each FSR specifies strategies for one or more of the following
(ISO 26262-3:2018, Clause 7.4.2.3):

| Strategy | Description |
|---|---|
| (a) Fault avoidance | Prevent the fault from occurring in the first place |
| (b) Fault detection and control | Detect the fault and control it or its resulting malfunctioning behaviour |
| (c) Safe state transition | Transition to (and if applicable from) a safe state |
| (d) Fault tolerance | Continue correct operation despite the presence of a fault |
| (e) Degradation | Reduce functionality gracefully (e.g. limp-home mode until ignition off) |
| (f) Driver warning — exposure reduction | Warn the driver to reduce the time spent in a hazardous operational situation |
| (g) Driver warning — controllability increase | Warn the driver to improve their ability to control the hazard (e.g. ABS warning lamp) |
| (h) FTTI compliance | Define the fault handling time interval (FHTI) so that FHTI ≤ FTTI |
| (i) Arbitration | Avoid hazardous events caused by improper arbitration between simultaneous control requests |

Strategies (c), (e), (f), and (g) together typically form the **warning and degradation
strategy** (ISO 26262-3:2018, Clause 7.4.2.3, Note).

Each FSR is specified considering (ISO 26262-3:2018, Clause 7.4.2.4):

* operating modes in which the FSR applies;
* the fault tolerant time interval (FTTI) from the safety goal;
* the safe state and, where applicable, emergency operation time interval (EOTI);
* functional redundancies.

FTA, FMEA, and HAZOP may be used to verify that the derived set of FSRs is complete
(ISO 26262-3:2018, Clause 7.4.2.4).

**Safe state specification** (ISO 26262-3:2018, Clause 7.4.2.5) — if a safe state is
reachable within an acceptable interval, it is specified explicitly.

* If it cannot be reached in time, emergency operation is specified instead
  (ISO 26262-3:2018, Clause 7.4.2.6).

**Driver actions** (ISO 26262-3:2018, Clause 7.4.2.7) — any assumed driver or
other-person action needed to prevent a safety goal violation must be written into the FSC:

* Includes the means available to that person to perform the action.
* Example: a driver can override an ACC brake activation by pressing the accelerator.

---

![From HARA results to safety goals (clause 3-6) and functional safety requirements (clause 3-7) — ISO 26262-3:2018, Figure 7](../assets/fsc-safety-goal-to-fsr.svg)

*Source: ISO 26262-3:2018, Figure 7 — reproduced for study purposes.*

---

### FSR Allocation (ISO 26262-3:2018, Clause 7.4.2.8)

FSRs are allocated to system architectural elements:

* Each allocated FSR inherits the ASIL of its parent safety goal.
* Where ASIL decomposition is used (ISO 26262-9:2018, Clause 5), the ASIL is split
  across redundant elements.
* If **freedom from interference** between elements cannot be argued
  (ISO 26262-9:2018, Clause 6), all elements are developed to the *highest* ASIL
  among the requirements allocated to them.
* For items spanning multiple E/E systems, FSRs are specified and allocated per
  individual E/E system, with random hardware fault metric targets allocated accordingly
  (ISO 26262-4:2018, Clause 6.4.5.2).

---

### Elements of Other Technologies (ISO 26262-3:2018, Clause 7.4.2.9)

For non-E/E elements (e.g. mechanical, hydraulic):

* FSRs are derived and allocated to the corresponding architectural elements.
* Interface FSRs are specified.
* Implementation is assured by measures outside ISO 26262's scope.
* No ASIL is assigned as a rule — adequacy is evidenced through safety validation
  (ISO 26262-4:2018, Clause 8).

---

### External Measures (ISO 26262-3:2018, Clause 7.4.2.10)

FSRs implemented by external measures (outside the item boundary):

* Derived and communicated to the responsible party, with interface FSRs specified.
* If the external measure is itself an E/E system, its FSRs must be addressed through
  ISO 26262.

---

### Safety Validation Criteria (ISO 26262-3:2018, Clause 7.4.3)

Acceptance criteria for safety validation are derived from the FSRs and the safety goals
(ISO 26262-3:2018, Clause 7.4.3.1):

* Validation runs throughout development, not only at the end
  (ISO 26262-3:2018, Clause 7.4.3.1, Note 2).

---

### Verification of the Functional Safety Concept (ISO 26262-3:2018, Clause 7.4.4)

The FSC is verified per ISO 26262-8:2018, Clause 9 for:

* consistency and compliance with the safety goals (ISO 26262-3:2018, Clause 7.4.4.1); and
* ability to mitigate or avoid the hazards identified in HARA.

A traceability-based argument is valid (ISO 26262-3:2018, Clause 7.4.4.1, Note 3):
if the item complies with all its FSRs, it complies with the safety goals.

* Verification methods: tests, trials, prototypes, simulations, expert judgement.
* Covers both transient and permanent fault behaviour.

---

## FSC Workflow (ISO 26262-3:2018, Clause 7)

### Objectives (ISO 26262-3:2018, Clause 7.1)

The objectives of the Functional Safety Concept are to:

* specify the item's functional (or degraded) behaviour needed to meet its safety goals;
* specify fault detection and control strategies;
* specify item-level fault-tolerance and mitigation strategies — by the item itself, the
  driver, or external measures;
* allocate the resulting FSRs to the system architectural design or to external measures; and
* verify the concept and specify safety validation criteria.

### Inputs (ISO 26262-3:2018, Clause 7.3)

The FSC takes as its prerequisites:

* the **item definition** from Clause 5 — item boundary, functions, operating modes;
* the **HARA report** and **HARA verification report** from Clause 6 — safety goals
  with ASILs; and
* a **preliminary system architectural design** — may be refined as the FSC develops
  (ISO 26262-3:2018, Clause 7.2).

### Requirements and Recommendations (ISO 26262-3:2018, Clause 7.4)

To produce the FSC, the standard requires:

* Derive FSRs from safety goals, applying fault strategies and timing constraints —
  see [Derivation of FSRs](#derivation-of-fsrs-iso-26262-32018-clause-742).
* Allocate each FSR to a system architectural element, inheriting its ASIL —
  see [FSR Allocation](#fsr-allocation-iso-26262-32018-clause-7428).
* Verify the FSC for consistency with safety goals and coverage of all hazards —
  see [Verification of the FSC](#verification-of-the-functional-safety-concept-iso-26262-32018-clause-744).

![FSC workflow: from safety goals to FSC report and verification report](../assets/fsc-workflow.svg)

### Work Products (ISO 26262-3:2018, Clause 7.5)

* **Functional safety concept** (ISO 26262-3:2018, Clause 7.5.1) — the FSRs, their
  allocation to architectural elements, and the warning and degradation strategy.
* **Functional safety concept verification report** (ISO 26262-3:2018, Clause 7.5.2) —
  evidence that the FSC is consistent with the safety goals and covers all identified hazards.

---

## Conclusion — Where the FSC Sits in the Safety Lifecycle

The Functional Safety Concept closes the concept phase (ISO 26262-3:2018). Its outputs —
the FSRs and their element allocation — are the direct inputs to the system, hardware, and
software development phases:

| Downstream phase | Standard | Receives from FSC |
|---|---|---|
| System design | ISO 26262-4:2018 | FSRs allocated to system elements; FTTI per safety goal |
| Hardware design | ISO 26262-5:2018 | Hardware FSRs; diagnostic coverage targets; SPFM/LFM targets |
| Software design | ISO 26262-6:2018 | Software FSRs; fault detection/reaction timing budgets |

For the fault and failure vocabulary used throughout hardware and software analysis, see
[FUSA_fault_failure.md](FUSA_fault_failure.md).

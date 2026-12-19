# Hazard Terminology and Risk Assessment — ISO 26262

---

## Introduction

Hazard Analysis and Risk Assessment (HARA) is the second of three sub-phases in the
**Concept Phase** (ISO 26262-3:2018):

* Follows the Item Definition (Clause 5); precedes the Functional Safety Concept (Clause 7).
* Identifies hazardous events caused by the item's malfunctioning behaviour.
* Classifies each event by Severity, Exposure and Controllability.
* Assigns an ASIL (or Quality Management) to each event and derives safety goals.
* Operates at the vehicle level, before any design decisions exist.

![The Concept Phase — Item Definition → HARA → Functional Safety Concept](../assets/part3-concept-phase-flow.svg)

**Table of Contents:**

- [Terminology](#terminology-iso-26262-12018-clause-3) — key ISO 26262 definitions: hazard, hazardous event, ASIL, safety goal, FMEA, HAZOP.
- [Concepts & Definitions](#hazard-analysis-and-risk-assessment-concepts--definitions) — ASIL vs SIL, the Severity / Exposure / Controllability classes, the ASIL determination table, situation analysis, and the malfunction taxonomy.
- [HARA Workflow](#hara-workflow-iso-26262-32018-clause-6) — objectives, inputs, requirements and work products of Clause 6.
- [Individual Roles](#individual-roles-in-the-hara-workflow-iso-26262-22018-clause-642) — project manager, safety manager, contributors and independence requirements.
- [Organisation Roles](#organization-roles-in-the-hara-workflow-iso-26262-82018-clause-5) — distributed-development interfaces, DIA, supplier selection and responsibility flow.
- [Conclusion](#conclusion--what-hara-produces-and-what-comes-next) — summary of outputs and the handoff to the Functional Safety Concept.

## Terminology (ISO 26262-1:2018, Clause 3)

* **Hazard** (ISO 26262-1:2018, Clause 3.75) — a potential source of harm caused by the item's *malfunctioning* behaviour.
    + Only malfunctions are in scope; intended behaviour that happens to cause harm is not a hazard under ISO 26262.

* **Operational situation** (ISO 26262-1:2018, Clause 3.104) — a scenario that can occur during the vehicle's life, such as driving at high speed, parking on a slope, or maintenance.
    + Hazards are always evaluated *in combination with* an operational situation.

* **Hazardous event** (ISO 26262-1:2018, Clause 3.77) — the combination of a hazard and an operational situation.
    + This is the unit of analysis in HARA: each hazardous event is classified and assigned an ASIL (or Quality Management).

* **Hazard analysis and risk assessment (HARA)** (ISO 26262-1:2018, Clause 3.76) — the method used to identify and classify hazardous events and derive safety goals with ASILs.
    + Performed at the vehicle level, on functional behaviour, before detailed design exists.
    + Full process: ISO 26262-3:2018, Clause 6.

* **ASIL — Automotive Safety Integrity Level** (ISO 26262-1:2018, Clause 3.6) — one of four risk-classification levels (A–D) assigned to a hazardous event.
    + Expresses the ISO 26262 requirements and safety measures needed to reduce residual risk to an acceptable level.
    + D is the most stringent, A the least.
    + A hazardous event that does not warrant an ASIL is classified **Quality Management (QM)**: no ISO 26262-specific safety requirements apply.

* **ASIL decomposition** (ISO 26262-1:2018, Clause 3.3) — apportioning a redundant safety requirement across sufficiently independent elements.
    + Reduces the ASIL each element must meet individually, while the combined arrangement still satisfies the original safety goal.
    + Does not apply to random-hardware-failure requirements (Note 2).
    + Confirmation measures remain pinned to the original ASIL regardless (Note 3).
    + Reference: ISO 26262-9:2018, Clause 5.

* **SIL — Safety Integrity Level** — defined in IEC 61508 (the parent standard), not in ISO 26262 itself.
    + SIL 1–4 describes integrity levels in IEC 61508.
    + ISO 26262 replaces SIL with ASIL A–D for road vehicles.
    + The two scales are not directly substitutable: ASIL adds the automotive-specific Exposure and Controllability axes to IEC 61508's purely probability-based SIL.

* **Safety goal** (ISO 26262-1:2018, Clause 3.139) — the top-level safety requirement derived from HARA at the vehicle level.
    + Expressed as a functional objective, never as a technological solution.
    + One safety goal can address several hazardous events, and vice versa (Note 1).
    + Carries: ASIL, safe state, fault tolerant time interval (FTTI), warning concept, degradation concept (attributes specified per ISO 26262-8:2018, Clause 6).

* **FMEA — Failure Mode and Effects Analysis** — a bottom-up inductive technique that enumerates
  failure modes of components and traces their effects upward to the vehicle level. Used in
  ISO 26262-3:2018, Clause 6.4.2.2 as one of the suitable systematic techniques for hazard
  identification.

* **HAZOP — Hazard and Operability Study** — a structured guide-word technique (e.g. "more than",
  "loss of", "reverse") applied to functions or signals to surface deviations that could become
  hazards. Also cited in ISO 26262-3:2018, Clause 6.4.2.2 alongside FMEA as a suitable hazard-identification method.

---

## Hazard Analysis and Risk Assessment Concepts & Definitions

### ASIL and SIL — Definitions and Classification

**SIL (IEC 61508)** is a discrete level (1–4) specifying the required risk-reduction for a
safety function. SIL 4 is the most demanding. It is derived from the tolerable hazard rate
and the probability of dangerous failure of the safety function.

| SIL | Probability of Dangerous Failure per Hour (continuous / high-demand mode) | Probability of Failure on Demand (low-demand mode) |
|---|---|---|
| SIL 1 | ≥ 10⁻⁶ to < 10⁻⁵ | ≥ 10⁻² to < 10⁻¹ |
| SIL 2 | ≥ 10⁻⁷ to < 10⁻⁶ | ≥ 10⁻³ to < 10⁻² |
| SIL 3 | ≥ 10⁻⁸ to < 10⁻⁷ | ≥ 10⁻⁴ to < 10⁻³ |
| SIL 4 | ≥ 10⁻⁹ to < 10⁻⁸ | ≥ 10⁻⁵ to < 10⁻⁴ |

*Source: IEC 61508-1:2010, Table 2 (low-demand) and Table 3 (continuous / high-demand).*

IEC 61508 distinguishes two demand modes (IEC 61508-1:2010, Clause 7.6.2.9):

* **Low-demand** — safety function demanded at most once per year.
* **Continuous or high-demand** — demanded more frequently or active continuously.

ISO 26262 replaces SIL with ASIL for road vehicles (ISO 26262-1:2018, Clause 3.6):

* ASIL is determined by three automotive-specific parameters (Severity, Exposure, Controllability).
* SIL uses a purely probabilistic tolerable-hazard-rate calculation (IEC 61508-5:2010, Annex A).
* The two scales are not interchangeable.

**ASIL (ISO 26262)** adapts SIL for automotive road vehicles. It is determined by three axes:

| Axis | Parameter | What it measures |
|---|---|---|
| S | Severity | Extent of harm if the hazardous event occurs |
| E | Exposure | Probability of being in the hazardous operational situation |
| C | Controllability | Ability of driver / others to avoid harm by timely reaction |

---

### Classes of Severity (ISO 26262-3:2018, Table 1 — Clause 6.4.3.2)

Underpinned by the Abbreviated Injury Scale (AIS), referenced in Annex B.

| Class | Description |
|---|---|
| S0 | No injuries — may be assigned only when consequences are clearly limited to material damage; **no ASIL required** |
| S1 | Light and moderate injuries |
| S2 | Severe and life-threatening injuries (survival probable) |
| S3 | Life-threatening injuries (survival uncertain), fatal injuries |

---

### Classes of Probability of Exposure (ISO 26262-3:2018, Table 2 — Clause 6.4.3.5)

Exposure is estimated per operational situation; the count of vehicles carrying the item is
explicitly excluded (ISO 26262-3:2018, Clause 6.4.3.6). E1–E4 each step by an order of magnitude.

| Class | Description |
|---|---|
| E0 | Incredible — requires recorded rationale; **no ASIL required** |
| E1 | Very low probability |
| E2 | Low probability |
| E3 | Medium probability |
| E4 | High probability |

---

### Classes of Controllability (ISO 26262-3:2018, Table 3 — Clause 6.4.3.8)

Assumes a driver in fit condition, licensed, and complying with traffic law (ISO 26262-3:2018, Clause 6.4.3.8, Note 2).

| Class | Description |
|---|---|
| C0 | Controllable in general — **no ASIL required** |
| C1 | Simply controllable |
| C2 | Normally controllable |
| C3 | Difficult to control or uncontrollable |

---

### ASIL Determination (Table 4 — Clause 6.4.3.10)

Each axis is rated independently and rounded up on doubt (ISO 26262-3:2018, Clause 6.4.3.1). Quality Management means no
ISO 26262-specific safety requirement; ordinary quality-management processes apply.

| Severity | Exposure | C1 | C2 | C3 |
|---|---|---|---|---|
| S1 | E1 | QM | QM | QM |
| S1 | E2 | QM | QM | QM |
| S1 | E3 | QM | QM | A |
| S1 | E4 | QM | A | B |
| S2 | E1 | QM | QM | QM |
| S2 | E2 | QM | QM | A |
| S2 | E3 | QM | A | B |
| S2 | E4 | A | B | C |
| S3 | E1 | QM | QM | A* |
| S3 | E2 | QM | A | B |
| S3 | E3 | A | B | C |
| S3 | E4 | B | C | D |

\* ISO 26262-3:2018, Clause 6.4.3.11: if several unlikely situations combine such that effective exposure falls
below E1, Quality Management may be argued even at S3/C3 — but requires explicit rationale.

**Study aid (not from ISO 26262):** assigning ordinal values S1–S3 → 1–3, E1–E4 → 1–4, C1–C3 → 1–3 and summing them gives a rough check against Table 4: sum ≤ 6 → QM, 7 → A, 8 → B, 9 → C, 10 → D. The authoritative result is always the lookup table (ISO 26262-3:2018, Table 4).

---

### Situation Analysis and Hazard Identification (Clause 6.4.2)

Hazard identification covers both correct use and reasonably foreseeable misuse (ISO 26262-3:2018, Clause 6.4.2.1).
- The standard requires systematic techniques.
- FMEA and HAZOP are specifically cited, supported by brainstorming, checklists, quality history, and field studies (ISO 26262-3:2018, Clause 6.4.2.2, Note 1).

**Malfunction taxonomy** — every hazard must be traceable to one of three malfunction types:

* **Loss of function** — the function is absent entirely (e.g. temperature sensor produces
  no output).
* **Incorrect function** — the function operates but with wrong output: more than intended,
  less than intended, in the wrong direction, or stuck at a fixed value.
* **Unintended function** — the function activates when it should not (e.g. braking applied
  without driver input).

**Combined effects** — losing one function can simultaneously knock out several others (ISO 26262-3:2018, Clause 6.4.2.6).
- Example: a power-supply failure takes down engine torque control, power steering, and forward illumination together.
- Each resulting hazard is treated individually.

**Granularity trap** (ISO 26262-3:2018, Clause 6.4.2.7) — describing operational situations at too fine a granularity can artificially lower the exposure class and under-state the ASIL.
- Similar situations must be aggregated.

**Operational situation checklist** (example dimensions; not from ISO 26262 — based on SAE J2980:2015, which provides guidance on populating ISO 26262 HARA operational situations):

| Dimension | Examples |
|---|---|
| Location | Highway, city street, car park, off-road |
| Road conditions | Surface friction, incline, road width |
| Driving manoeuvre | Start-up, turning, evasive lane change, emergency braking |
| Vehicle state | Accelerating, coasting, parked, post-collision |
| Environment | Side wind, oncoming traffic, pedestrians, traffic jam |
| Vehicle configuration | Trailer attached, heavily laden, fault codes present |

---

## HARA Workflow (ISO 26262-3:2018, Clause 6)

### Objectives (ISO 26262-3:2018, Clause 6.1)

The objectives of HARA are to:

* identify and categorise the hazards caused by malfunctioning behaviour of the item;
* formulate safety goals related to the prevention or mitigation of the hazardous events,
  together with their corresponding ASILs; and
* determine whether each hazardous event requires safety measures (ASIL A–D) or only
  Quality Management.

### Inputs (ISO 26262-3:2018, Clause 6.3)

HARA takes as its prerequisite the **item definition** produced in Clause 5
(ISO 26262-3:2018, Clause 6.3). The item definition provides:

* the item's functions, operating modes and states;
* environmental conditions and legal/regulatory constraints; and
* known hazards and failure modes from prior or comparable items.

### Requirements and Recommendations (ISO 26262-3:2018, Clause 6.4)

To perform HARA, the standard requires:

* Evaluate the item without any internal safety mechanisms — classification reflects
  unmitigated risk (Clause 6.4.1).
* Identify hazards at the vehicle level using the malfunction taxonomy and systematic
  techniques — see [Situation Analysis and Hazard Identification](#situation-analysis-and-hazard-identification-clause-642).
* Classify each hazardous event by Severity, Exposure and Controllability and look up
  the ASIL — see [ASIL Determination](#asil-determination-table-4--clause-64310).
* Derive one safety goal per ASIL-carrying event as a functional objective —
  see [Determination of Safety Goals](#determination-of-safety-goals-iso-26262-32018-clause-644).
* Verify operational-situation coverage and consistency between safety goals and ASILs
  per ISO 26262-8:2018, Clause 9 (Clause 6.4.6).

![HARA workflow: from item functions to HARA report and verification report](../assets/hara-workflow.svg)

### Work Products (ISO 26262-3:2018, Clause 6.5)

* **HARA report** (ISO 26262-3:2018, Clause 6.5.1) — hazardous events, their S/E/C
  classification, derived ASILs, and safety goals.
* **HARA verification report** (ISO 26262-3:2018, Clause 6.5.2) — evidence of completeness
  and internal consistency.

---

## Individual roles in the HARA Workflow (ISO 26262-2:2018, Clause 6.4.2)

ISO 26262 assigns HARA responsibilities to **roles**, not to job titles. The standard
names exactly two roles at the project level — a project manager and a safety manager.

### Project Manager (ISO 26262-2:2018, Clause 6.4.2.1–6.4.2.4)

The project manager is appointed at the initiation of product development concerning
the item (ISO 26262-2:2018, Clause 6.4.2.1). In the context of HARA, the project
manager:

* **ensures the safety activities are performed** and ISO 26262 compliance is achieved
  (ISO 26262-2:2018, Clause 6.4.2.2);
* **verifies the organisation provided resources** for the safety activities, including
  HARA (ISO 26262-2:2018, Clause 6.4.2.3); and
* **appoints the safety manager** (ISO 26262-2:2018, Clause 6.4.2.4) — a role the
  project manager can hold personally (Note 1).

In a distributed development the customer and the supplier each appoint their own
project manager (ISO 26262-2:2018, Clause 6.4.2.1 Note).

### Safety Manager (ISO 26262-2:2018, Clause 6.4.6.1–6.4.6.3)

The safety manager plans and tracks HARA execution:

* **plans and coordinates** the safety activities in which the organisation is involved,
  including HARA (ISO 26262-2:2018, Clause 6.4.6.1);
* **maintains the safety plan** and monitors progress against it
  (ISO 26262-2:2018, Clause 6.4.6.2); and
* **assigns responsibilities** for performing individual safety activities and
  communicates them within the organisation (ISO 26262-2:2018, Clause 6.4.6.3).

The safety manager may delegate tasks to persons with the required skills, competence
and qualifications (ISO 26262-2:2018, Clause 6.4.6.1 Note 1, referencing 5.4.4).

### HARA Contributors

The standard does not prescribe specific specialists but requires that the team is
**competent** (ISO 26262-2:2018, Clause 5.4.4.1) and that the techniques used are
**systematic** (ISO 26262-3:2018, Clause 6.4.2.2 — FMEA and HAZOP are cited).

### Independence for HARA Confirmation Review

HARA requires independence level **I3** regardless of ASIL (ISO 26262-2:2018, Table 1).
I3 means the reviewer is independent of management, resources and release authority
from the responsible department.

| Confirmation measure | QM | ASIL A | ASIL B | ASIL C | ASIL D |
|---|---|---|---|---|---|
| Hazard analysis and risk assessment | I3 | I3 | I3 | I3 | I3 |


---

## Organization roles in the HARA Workflow (ISO 26262-8:2018, Clause 5)

The rules for distributed development live in ISO 26262-8:2018, Clause 5 (Interfaces
within Distributed Developments), and apply **at every tier** of the customer–supplier
chain:

> "Requirements on the customer-supplier relationship shall apply to each level of the
> customer-supplier relationship." — ISO 26262-8:2018, Clause 5.4.1.2
>
> "This includes subcontracts taken out by the supplier or subcontracts taken out by
> those subcontractors, etc." — Note 1
>
> "Internal suppliers can be managed in the same way as external suppliers." — Note 2

### HARA Delegation — the Handoff Rule (ISO 26262-8:2018, Clause 5.4.3.2)

> "If the supplier conducts the hazard analysis and risk assessment, then the hazard
> analysis and risk assessment **shall be provided to the customer for verification and
> approval**." — ISO 26262-8:2018, Clause 5.4.3.2

The party responsible for the concept phase creates the Functional Safety Concept
(ISO 26262-8:2018, Clause 5.4.3.3).

### Development Interface Agreement (ISO 26262-8:2018, Clause 5.4.3.1)

The customer and supplier jointly specify a DIA that covers
(ISO 26262-8:2018, Clause 5.4.3.1):

* **(a)** appointment of **both** the customer's and the supplier's safety managers;
* **(b)** joint tailoring of the safety activities (per ISO 26262-2:2018, Clause 6.4.5);
* **(c)** the split of safety-lifecycle activities between the two parties;
* **(d)** the work products to be shared, including reviews;
* **(e)** responsibility assignment per activity (ISO 26262-8:2018, Clause 5.4.3.1(e); RASIC or equivalent tool may be used but is not prescribed by the standard);
* **(f)** target values for hardware metrics;
* **(g)** who performs safety validation;
* **(h)** functional safety assessment planning; and
* **(k)** audit rights at the supplier's premises.

Both parties define their own safety plan for their respective safety activities
(ISO 26262-2:2018, Clause 6.4.6.10). The DIA example in ISO 26262-8:2018, Annex B
shows the HARA being delivered from supplier to customer as an explicit work-product
handoff (Table B.1 row B.1).

### Supplier Selection for HARA-Bearing Work (ISO 26262-8:2018, Clause 5.4.2)

The customer evaluates the supplier's capability to develop items of comparable
complexity and ASIL (ISO 26262-8:2018, Clause 5.4.2.1), considering:

* the supplier's quality management system;
* past performance and track record;
* prior functional safety assessments (per ISO 26262-2:2018, Clause 6.4.12); and
* the supplier's response to the RFQ, which must carry a formal request to comply with
  ISO 26262 and state the safety goals, ASILs and failure-rate targets if known
  (ISO 26262-8:2018, Clause 5.4.2.2).

### Responsibility Flow Across the Supply Chain

![Organizations in HARA distributed development: OEM, supplier and DIA responsibilities](../assets/hara-distributed-development.svg)

* If the supplier performs HARA, the OEM verifies and approves it
  (ISO 26262-8:2018, Clause 5.4.3.2).
* The DIA records responsibility assignments (RASIC) per activity
  (ISO 26262-8:2018, Clause 5.4.3.1).
* The supplier appoints its own safety manager and defines its own safety plan
  (ISO 26262-2:2018, Clause 6.4.6.10), and reports progress and safety anomalies to the
  customer (ISO 26262-8:2018, Clause 5.4.4).
* The same DIA obligations cascade to every tier of subcontract
  (ISO 26262-8:2018, Clause 5.4.1.2).
* When the highest ASIL is (B), C or D, a functional safety assessment is planned and
  its reports delivered to both sides (ISO 26262-8:2018, Clause 5.4.5).

---

## Conclusion — What HARA Produces and What Comes Next

HARA operates at the vehicle level on functional behaviour, before detailed design
exists (ISO 26262-3:2018, Clause 6.2). The process follows a fixed sequence:

1. Item functions and operating modes are defined (item definition, ISO 26262-3:2018,
   Clause 5).
2. Hazardous events are identified by applying the malfunction taxonomy (loss of function,
   incorrect function, unintended function) across all operational situations.
3. Each hazardous event is rated on Severity, Exposure, and Controllability and looked up
   in the ASIL Determination table (ISO 26262-3:2018, Table 4).
4. One safety goal per ASIL-carrying hazardous event is derived — expressed as a functional
   objective, not a design decision.
5. The HARA and its safety goals are verified for completeness and consistency
   (ISO 26262-3:2018, Clause 6.4.6).

The two mandatory outputs — the **HARA report** and the **HARA verification report** —
feed into the **Functional Safety Concept** (ISO 26262-3:2018, Clause 7), where safety
goals are decomposed into Functional Safety Requirements (FSRs) and allocated to system
elements. See [FUSA_FunctionalSafety.md](FUSA_FunctionalSafety.md).

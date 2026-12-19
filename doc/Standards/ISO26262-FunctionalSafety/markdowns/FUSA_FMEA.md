# Failure Mode and Effects Analysis (FMEA) — ISO 26262

---

## Terminology

* **Failure mode** — the specific way in which a component or function ceases to perform as intended.
    + Examples: open circuit, stuck-at-high output, signal inverted, response delayed beyond specification.

* **Effect** — the consequence of a failure mode on the next level of the system hierarchy, up to and including the vehicle level.
    + Local effect: immediate consequence within the same element.
    + System effect: consequence at the system boundary or vehicle level.

* **Cause** — the mechanism that produces the failure mode.
    + Examples: electromigration, ESD, software defect, thermal stress, ageing.

* **Failure** (ISO 26262-1:2018, Clause 3.50) — the termination of the ability of an element to perform a function as required, caused by a fault manifesting. Can be permanent or transient.

* **Fault** (ISO 26262-1:2018, Clause 3.54) — an abnormal condition that can cause an element or item to fail. Covers permanent, intermittent, and transient faults.

* **Safety mechanism** (ISO 26262-1:2018, Clause 3.142) — a technical solution implemented in hardware or software to detect faults or control failures, in order to maintain the item in a safe state or achieve a safe state.

* **Diagnostic coverage (DC)** (ISO 26262-1:2018, Clause 3.36) — the fraction of the failure rate of a hardware element, or of a failure mode, covered by safety mechanisms.

* **Single-point fault** (ISO 26262-1:2018, Clause 3.156) — a hardware fault in an element that directly violates a safety goal, where no safety mechanism covers any fault in that element.

* **Residual fault** (ISO 26262-1:2018, Clause 3.125) — the portion of a random hardware fault that by itself violates a safety goal and is not controlled by any safety mechanism.

* **ASIL — Automotive Safety Integrity Level** (ISO 26262-1:2018, Clause 3.6) — one of four risk-classification levels (A–D) assigned to a hazardous event. D is the most stringent, A the least.

* **SPFM — Single-Point Fault Metric** (ISO 26262-5:2018, Clause 8.4.5) — a hardware metric expressing the fraction of single-point and residual faults that are covered by safety mechanisms. Minimum target values depend on the ASIL.

* **LFM — Latent Fault Metric** (ISO 26262-5:2018, Clause 8.4.6) — a hardware metric expressing the fraction of latent multiple-point faults that are covered by safety mechanisms or perceived by the driver within the multiple-point fault detection time interval.

---

## What FMEA Is

FMEA is a **bottom-up, inductive** technique. Starting from individual components, it asks: "how can this fail?", then traces each failure mode upward through the system hierarchy to identify the effect at the vehicle level.

It is used in ISO 26262 at three distinct stages:

1. **Concept phase** — cited in ISO 26262-3:2018, Clause 6.4.2.2 as one of the suitable systematic methods for hazard identification in HARA. At this stage FMEA operates on functions and signals, before hardware design exists.

2. **System-level development** — cited in ISO 26262-4:2018, Clause 8 as a safety analysis method for verifying that the system design correctly implements the technical safety concept. FMEA is applied to system-level interactions and interfaces to confirm TSR allocation and to identify failure modes that the concept-phase analysis may not have covered.

3. **Hardware design phase** — mandated by ISO 26262-5:2018, Clause 8.4 for evaluating hardware architectural metrics (SPFM and LFM). At this stage FMEA operates on hardware elements (ICs, passives, connectors) and their random failure modes.

FMEA is **not** the same as HARA. HARA assigns an ASIL to a hazardous event at the vehicle level. FMEA is an analytical tool that *feeds into* HARA by identifying which failure modes lead to which hazardous events.

---

## FMEA Variants Used in ISO 26262

### System FMEA (concept phase)

Applied to functions and signals at the system level, before hardware design. Used to populate the hazard list for HARA (ISO 26262-3:2018, Clause 6.4.2.2). Failure modes are expressed as:

* Loss of function — the function is absent entirely.
* Incorrect function — the function operates but with wrong output: more than intended, less than intended, in the wrong direction, or stuck at a fixed value.
* Unintended function — the function activates when it should not.

### System-Level Safety Analysis (system design phase)

Applied during system-level development (ISO 26262-4:2018, Clause 8) to verify that the technical safety concept is correctly realised in the system design. FMEA at this stage:

* confirms that technical safety requirements (TSRs) are allocated to the correct hardware and software elements;
* identifies system-level failure modes not visible during the concept phase; and
* verifies that safety mechanisms at the system level provide adequate coverage.

The work products are the system safety analysis report and the system design specification (ISO 26262-4:2018, Clause 8.5).

### Hardware FMEA (design phase)

Applied to hardware elements (sub-ICs, board components, connectors) during hardware detailed design. The purpose is to:

* classify each failure mode as single-point, residual, latent, or safe;
* compute SPFM and LFM against the targets in ISO 26262-5:2018, Table 4 and Table 5; and
* identify where additional safety mechanisms are needed to meet those targets.

ISO 26262-10:2018, Clause 9 provides additional guidance on applying FMEA in the automotive context.

---

## FMEA Table Structure

A standard FMEA table (per IEC 60812, referenced by ISO 26262) contains the following columns:

| Column | Purpose |
|---|---|
| Item / Function | The element or function being analysed |
| Failure Mode | The way the element or function fails |
| Cause | The mechanism producing the failure mode |
| Local Effect | Consequence within the element |
| System Effect | Consequence at system or vehicle level |
| Fault Classification | Single-point / residual / latent / safe |
| Safety Mechanism | Existing mechanism covering this failure mode |
| DC | Diagnostic coverage of that mechanism |
| Remarks / Actions | Required design changes or mitigations |

For hardware FMEA, columns for failure rate λ (from reliability databases, e.g. IEC 62380 or SN 29500) and covered/uncovered failure rate contributions are added to support SPFM and LFM calculations.

---

## Fault Classification in Hardware FMEA

Each failure mode is classified according to whether it can directly violate a safety goal and whether a safety mechanism covers it:

| Classification | Definition |
|---|---|
| Single-point fault | No safety mechanism covers any fault in this element; failure directly violates a safety goal |
| Residual fault | A safety mechanism exists but does not cover this failure mode; uncovered portion violates the safety goal |
| Latent fault | Multiple-point fault not detected by a safety mechanism or the driver within the MPFDI |
| Safe fault | Failure mode that cannot meaningfully raise the probability of violating a safety goal |

---

## Hardware Architectural Metrics

ISO 26262-5:2018, Clause 8.4 requires the hardware design to satisfy SPFM and LFM targets as an objective measure of random hardware fault coverage.

**SPFM** measures coverage of single-point and residual faults:

> SPFM = 1 − (λ\_SPF + λ\_RF) / λ\_total

**LFM** measures coverage of latent multiple-point faults:

> LFM = 1 − λ\_latent / λ\_MPF\_total

Minimum target values per ASIL (ISO 26262-5:2018, Table 4 and Table 5):

| ASIL | SPFM target | LFM target |
|---|---|---|
| B | ≥ 90 % | ≥ 60 % |
| C | ≥ 97 % | ≥ 80 % |
| D | ≥ 99 % | ≥ 90 % |

ASIL A has no mandatory metric target (ISO 26262-5:2018, Clause 8.4.2 Note).

---

## FMEA in the ISO 26262 Workflow

![FMEA workflow across three ISO 26262 lifecycle phases: concept (Part 3), system-level development (Part 4), and hardware design (Part 5)](../assets/fmea-workflow.svg)

---

## Worked Example — ADC Throttle Position Sensor

**Component:** 12-bit SAR ADC reading a resistive throttle position sensor.

| Failure Mode | Cause | Effect | Classification | Safety Mechanism |
|---|---|---|---|---|
| Output stuck at 0xFFF (max) | Reference voltage short | Throttle reads 100% when pedal is at rest | Single-point | Plausibility check vs second sensor |
| Output stuck at 0x000 | ADC input open | Engine torque commanded = 0 while driving | Single-point | Watchdog: plausibility vs vehicle speed |
| Conversion result drifts +5% | Vref ageing | Over-torque at all positions | Residual | End-of-line calibration; no run-time check |
| ADC reports "ready" but no conversion triggered | Clock domain crossing failure | Stale value used | Latent | Periodic self-test (BIST) on ADC |

---

## Limitations of FMEA

* FMEA is **single-failure focused** by default. Dependent failures (CCF, CMF) and multiple-fault combinations require additional techniques such as Fault Tree Analysis (FTA) or Dependent Failure Analysis (DFA) per ISO 26262-9:2018, Clause 7.
* FMEA does not discover hazards arising from correct system behaviour. That is HAZOP's role (see [FUSA_HAZOP.md](FUSA_HAZOP.md)).
* An incomplete component list produces an incomplete FMEA. Checklists and design reviews are recommended as complementary methods.

---

## References

* ISO 26262-1:2018, Clause 3 — vocabulary (fault, failure, safety mechanism, DC, SPFM, LFM)
* ISO 26262-3:2018, Clause 6.4.2 — hazard identification using FMEA
* ISO 26262-4:2018, Clause 8 — system design and safety analysis using FMEA
* ISO 26262-5:2018, Clause 8.4 — hardware architectural metrics
* ISO 26262-10:2018, Clause 9 — guidance on FMEA application
* IEC 60812:2018 — FMEA procedure (normatively referenced by ISO 26262)
* IEC 62380 / SN 29500 — component failure rate databases (for hardware FMEA)

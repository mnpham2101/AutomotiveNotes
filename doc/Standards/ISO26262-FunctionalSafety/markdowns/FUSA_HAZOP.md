# Hazard and Operability Study (HAZOP) — ISO 26262

---

## Terminology

* **Hazard** (ISO 26262-1:2018, Clause 3.75) — a potential source of harm caused by the item's malfunctioning behaviour. Only malfunctions are in scope; intended behaviour that happens to cause harm is not a hazard under ISO 26262.

* **Operational situation** (ISO 26262-1:2018, Clause 3.104) — a scenario that can occur during the vehicle's life, such as driving at high speed, parking on a slope, or maintenance. Hazards are always evaluated in combination with an operational situation.

* **Hazardous event** (ISO 26262-1:2018, Clause 3.77) — the combination of a hazard and an operational situation. This is the unit of analysis in HARA: each hazardous event is classified and assigned an ASIL (or QM).

* **HARA — Hazard Analysis and Risk Assessment** (ISO 26262-1:2018, Clause 3.76) — the method used to identify and classify hazardous events and derive safety goals with ASILs. Performed at the vehicle level, on functional behaviour, before detailed design exists. Full process: ISO 26262-3:2018, Clause 6.

* **Safety goal** (ISO 26262-1:2018, Clause 3.139) — the top-level safety requirement derived from HARA at the vehicle level, expressed as a functional objective, never as a technological solution.

* **ASIL — Automotive Safety Integrity Level** (ISO 26262-1:2018, Clause 3.6) — one of four risk-classification levels (A–D). D is the most stringent, A the least. Determined by Severity (S), Exposure (E), and Controllability (C) ratings.

* **Guide word** — a standard short phrase applied to a process parameter or function to prompt structured deviation thinking. HAZOP uses a fixed vocabulary of guide words to prevent analysts from missing categories of deviation.

* **Deviation** — a departure from the intended behaviour obtained by combining a guide word with a process parameter or function attribute (e.g. "More" + "Vehicle speed" = "Higher speed than commanded").

* **Node** — a defined section of the system (a function, signal path, or sub-system) on which a set of HAZOP guide words is applied in one analytical pass.

---

## What HAZOP Is

HAZOP is a **top-down, deductive** structured brainstorm. A facilitator leads a multi-disciplinary team through every system node, applying a fixed set of guide words to each parameter. The technique surfaces deviations in intended behaviour that could become hazards — without requiring a component-level fault model.

It originated in the chemical process industry (IEC 61882, referenced by ISO 26262) and was adapted for automotive systems. It is applied at the **functional level**, before detailed hardware or software design.

ISO 26262-3:2018, Clause 6.4.2.2 cites HAZOP alongside FMEA as one of the suitable systematic methods for hazard identification in HARA.

HAZOP is **not** the same as FMEA:

| Aspect | HAZOP | FMEA |
|---|---|---|
| Direction | Top-down | Bottom-up |
| Starting point | Functions and signals | Components |
| Fault model needed? | No | Yes |
| Phase | Concept (before design) | Concept, system design, and hardware design |
| Strength | Finds interaction and interface hazards | Finds component-level failure effects |

For FMEA, see [FUSA_FMEA.md](FUSA_FMEA.md).

---

## Standard HAZOP Guide Words

The guide words below are from IEC 61882:2016, adapted for automotive functional analysis:

| Guide Word | Meaning | Automotive Example |
|---|---|---|
| **No / None** | Complete negation of the intent | No torque output when demanded |
| **More** | Quantitative increase | Higher torque than commanded |
| **Less** | Quantitative decrease | Lower braking force than commanded |
| **As Well As** | A qualitative modification — something in addition | Torque output plus unwanted gear shift |
| **Part of** | Only part of the intent is achieved | Only two of four wheel brakes actuate |
| **Reverse** | Logical opposite of the intent | Braking force applied when accelerating |
| **Other Than** | Complete substitution — a different outcome | Steering input routed to wrong actuator |
| **Early / Late** | Deviation in timing (automotive supplement) | ABS activates too early; airbag deploys late |
| **Before / After** | Deviation in sequence | ABS activates before wheel lock detected |

---

## HAZOP Technique Process

### 1. Define the scope and nodes

Divide the system into nodes — logical sections that can be analysed independently. For an automotive item, nodes typically correspond to:

* top-level functions (propulsion, braking, steering);
* signal flows between sub-systems (CAN message, sensor output, power supply rail); or
* operational modes (normal drive, limp-home, power-off).

### 2. Define parameters for each node

For each node, list the parameters that describe its intended behaviour. Parameters may include:

* Function present / absent
* Signal value (magnitude, range, units)
* Signal direction
* Timing (frequency, latency, duration)
* Sequence of events
* Physical medium (voltage, current, temperature)

### 3. Apply guide words systematically

For each parameter, apply each guide word in turn to generate a deviation. The team then answers three questions:

1. **Can this deviation occur?** (credible cause)
2. **What is the effect at vehicle level?** (consequence)
3. **Is the effect a hazard?** (is it harmful and caused by malfunction?)

Deviations without a credible cause, or whose effects are not hazardous, are recorded briefly and dismissed.

### 4. Record and classify findings

Each confirmed hazardous deviation becomes a candidate hazardous event, recorded with:

* node and parameter;
* guide word applied;
* deviation description;
* credible causes;
* effect at vehicle level; and
* preliminary classification (severity category).

These feed into the HARA S/E/C rating and ASIL determination.

---

## HAZOP in the ISO 26262 Workflow

![HAZOP workflow: Node Decomposition, Guide Word Application, Deviation Assessment feeding into HARA Classification and Safety Goals](../assets/hazop-workflow.svg)

HAZOP operates before detailed hardware or software design exists (ISO 26262-3:2018, Clause 6.2). It identifies hazards at the **vehicle level** from functional deviations. FMEA may then be used in the design phases to trace how component failures produce those deviations.

---

## Malfunction Taxonomy — Connecting HAZOP to ISO 26262

ISO 26262-3:2018, Clause 6.4.2.5 requires that every identified hazard be traceable to one of three malfunction types. HAZOP deviations map to this taxonomy naturally:

| Malfunction type | Corresponding guide words |
|---|---|
| Loss of function | No / None, Part of |
| Incorrect function | More, Less, Reverse, Other Than |
| Unintended function | As Well As, Early, Before |

This mapping ensures completeness: if all guide words are applied to all parameters, all three malfunction types will be covered.

---

## Worked Example — Electronic Throttle Control

**Node:** Throttle position demand signal (driver pedal → ECU)

| Parameter | Guide Word | Deviation | Credible Cause | Vehicle-Level Effect | Hazard? |
|---|---|---|---|---|---|
| Signal value | More | Higher throttle demand than driver requests | Sensor short to supply | Unintended acceleration | Yes — S3 |
| Signal value | Less | Lower throttle demand than driver requests | Sensor open circuit | Loss of acceleration ability | Yes — S2 |
| Signal value | No | Zero demand regardless of pedal position | Sensor harness break | Engine stalls in traffic | Yes — S2 |
| Signal value | Reverse | Braking mapped to throttle increase | Software pin mapping error | Acceleration when decelerating | Yes — S3 |
| Timing | Late | Demand arrives with excess latency | CAN bus congestion | Sluggish response in emergency manoeuvre | Yes — S1 |
| Sequence | Before | Throttle opens before ignition authorised | Power-on race condition | Unintended creep at engine start | Yes — S2 |

---

## HAZOP Facilitation and Independence

ISO 26262-3:2018, Clause 6.4.2.2 requires that hazard identification methods be **systematic**. This implies a structured session, not an ad hoc discussion. Best practice (IEC 61882:2016, Clause 7):

* **Facilitator** — leads the session, ensures guide words are applied to all parameters, records findings. Should be independent of the design team.
* **Recorder** — documents deviations, causes, and effects in real time.
* **Domain specialists** — system architect, safety engineer, software lead, test engineer. The team must collectively cover the full system and its operational environment.

HARA requires confirmation review at independence level **I3** (ISO 26262-2:2018, Table 1). This applies to the HARA report as a whole, including any hazards identified by HAZOP.

---

## Limitations of HAZOP

* HAZOP requires experienced facilitators. An inexperienced session can miss deviations or waste time on implausible ones.
* HAZOP does not quantify probability. It identifies deviations and their effects; the S/E/C rating is done separately in HARA.
* HAZOP is most effective at functional and signal level. For hardware-level failure modes, FMEA is more appropriate (see [FUSA_FMEA.md](FUSA_FMEA.md)).
* Combined effects — where losing one function simultaneously knocks out others — can be missed if nodes are defined too narrowly (ISO 26262-3:2018, Clause 6.4.2.6).

---

## References

* ISO 26262-1:2018, Clause 3 — vocabulary (hazard, operational situation, hazardous event, ASIL)
* ISO 26262-3:2018, Clause 6.4.2 — hazard identification, citing HAZOP as a suitable method
* ISO 26262-10:2018, Clause 8 — guidance on HARA, including HAZOP application
* IEC 61882:2016 — HAZOP study guide (normatively referenced by ISO 26262)

# Safety Lifecycle — ISO 26262

---

## Introduction

The **safety lifecycle** (ISO 26262-2:2018, Clause 6.4.3) is the reference model that
organises all ISO 26262 activities from concept through decommissioning:

* Applies to each **item** under development, at the vehicle level.
* Runs in phases — concept, system design, hardware/software development, integration,
  production, and decommissioning — governed by **Part 2** (safety management) throughout.
* Follows a **V-model**: requirements flow down through concept → system → HW/SW;
  verification and validation flow back up through integration → system test → safety validation.
* Supported at every phase by Part 8 (supporting processes), Part 9 (safety analyses),
  and Part 10 (guidelines).

![Safety lifecycle overview: concept, system design, HW/SW development, integration, production](../assets/safety-lifecycle-overview.svg)

**Table of Contents:**

- [Terminology](#terminology) — safety lifecycle, item, element, functional safety, safety goal, FSR, TSR, safety case, confirmation measure.
- [Concept Phase (Part 3)](#concept-phase-part-3) — item definition, HARA, functional safety concept.
- [System Level (Part 4)](#product-development-system-level-part-4) — technical safety concept, system design, integration and testing, safety validation.
- [Hardware Level (Part 5)](#product-development-hardware-level-part-5) — HW safety requirements, hardware design, HW integration and testing.
- [Software Level (Part 6)](#product-development-software-level-part-6) — SW safety requirements, architectural design, unit design, unit and integration testing.
- [Production and Operation (Part 7)](#production-operation-and-decommissioning-part-7) — production control, field monitoring, decommissioning.
- [References](#references)

---

## Terminology

* **Safety lifecycle** (ISO 26262-1:2018, Clause 3.136) — the lifecycle of a safety-related item, beginning with the concept phase and ending with decommissioning. All safety activities are organized within this lifecycle.

* **Item** (ISO 26262-1:2018, Clause 3.84) — a system or combination of systems to which ISO 26262 is applied. Defined at the vehicle level.

* **Element** (ISO 26262-1:2018, Clause 3.41) — a system, component, hardware part, or software unit that is part of an item.

* **Functional safety** (ISO 26262-1:2018, Clause 3.67) — the absence of unreasonable risk due to hazards caused by malfunctioning behaviour of electrical and electronic systems.

* **Safety goal** (ISO 26262-1:2018, Clause 3.139) — the top-level safety requirement derived from HARA, expressed as a functional objective with an ASIL. See [FUSA_hazard.md](FUSA_hazard.md).

* **Functional safety requirement (FSR)** (ISO 26262-1:2018, Clause 3.69) — an implementation-independent safety requirement derived from a safety goal, carrying an ASIL. See [FUSA_FunctionalSafety.md](FUSA_FunctionalSafety.md).

* **Technical safety requirement (TSR)** (ISO 26262-1:2018, Clause 3.168) — an implementation-oriented safety requirement derived from an FSR, specifying design-level behaviour for a hardware or software element.

* **Safety validation** (ISO 26262-1:2018, Clause 3.149) — the assurance, based on examination and testing, that the safety goals are sufficient and have been achieved by the item.

* **Safety case** (ISO 26262-1:2018, Clause 3.134) — an argument, supported by evidence from the safety activities, that the item achieves functional safety.

* **Work product** (ISO 26262-1:2018, Clause 3.182) — a documented output of a phase or activity within the safety lifecycle, such as a report, specification, or test result.

* **Confirmation measure** (ISO 26262-1:2018, Clause 3.21) — a review, audit, or assessment used to verify that a work product meets its requirements. The required independence level depends on the ASIL (ISO 26262-2:2018, Table 1).

---

## Concept Phase (Part 3)

The concept phase operates at the vehicle level, before detailed design. It identifies what can go wrong and what the system must achieve to be safe.

### Item Definition (Clause 5)

**Objectives** (Clause 5.1): Define the item, its functions, interfaces, boundaries, and operational conditions. Establish the scope for subsequent safety activities.

**Inputs** (Clause 5.3):

* Description of the item's intended functionality and operating environment
* Preliminary architecture (if available)
* Regulatory and legal requirements

**Requirements** (Clause 5.4): The item definition shall describe the item's functions, interfaces, environmental conditions, operational modes, and known failure behaviours from previous generations or similar items.

**Work Products** (Clause 5.5):

* Item definition

### Hazard Analysis and Risk Assessment (Clause 6)

**Objectives** (Clause 6.1): Identify and classify hazardous events arising from the item's malfunctioning behaviour. Determine ASILs. Derive safety goals.

**Inputs** (Clause 6.3):

* Item definition (from Clause 5)

**Requirements** (Clause 6.4): Apply systematic hazard identification methods (FMEA, HAZOP, brainstorming). Classify each hazardous event by severity (S), exposure (E), and controllability (C) to determine an ASIL (Table 4). Formulate one safety goal per ASIL-carrying hazardous event.

**Work Products** (Clause 6.5):

* HARA report (hazardous events, ASILs, safety goals)
* HARA verification report

For hazard identification techniques, see [FUSA_hazard.md](FUSA_hazard.md), [FUSA_FMEA.md](FUSA_FMEA.md), and [FUSA_HAZOP.md](FUSA_HAZOP.md).

### Functional Safety Concept (Clause 7)

**Objectives** (Clause 7.1): Derive functional safety requirements from the safety goals. Allocate FSRs to architectural elements of the preliminary system design.

**Inputs** (Clause 7.3):

* HARA report and safety goals (from Clause 6)
* Item definition (from Clause 5)
* Preliminary architectural assumptions

**Requirements** (Clause 7.4): Each safety goal shall be refined into one or more FSRs. FSRs specify fault detection, fault indication, failure mitigation, transition to safe state, fault tolerance, driver warning, and arbitration. Each FSR shall inherit the ASIL of its parent safety goal (or be decomposed per Part 9).

**Work Products** (Clause 7.5):

* Functional safety concept (FSRs with ASIL allocation to elements)

See [FUSA_FunctionalSafety.md](FUSA_FunctionalSafety.md).

---

## Product Development: System Level (Part 4)

System-level development translates the functional safety concept into a technical design. It bridges the gap between concept-level FSRs and the detailed HW/SW requirements.

### Technical Safety Concept (Clause 7)

**Objectives** (Clause 7.1): Derive technical safety requirements from the FSRs. Allocate TSRs to system elements (hardware, software, or both).

**Inputs** (Clause 7.3):

* Functional safety concept (from Part 3, Clause 7)
* Preliminary system architecture

**Requirements** (Clause 7.4): Each FSR shall be refined into one or more TSRs. TSRs shall specify concrete, verifiable design-level behaviour: safe states, transition times, fault detection intervals, diagnostic coverage targets, and warning strategies. ASIL is inherited or decomposed.

**Work Products** (Clause 7.5):

* Technical safety concept (TSRs with ASIL allocation)

### System Design (Clause 8)

**Objectives** (Clause 8.1): Design the system architecture to implement the technical safety concept. Verify through safety analysis that the design meets the TSRs.

**Inputs** (Clause 8.3):

* Technical safety concept (from Clause 7)
* Hardware-software interface (HSI) specification

**Requirements** (Clause 8.4): The system design shall realize the TSRs. Safety analysis (FMEA, FTA, or equivalent) shall be applied to verify completeness and to identify failure modes not covered by the technical safety concept. The HSI shall be specified to delineate hardware and software responsibilities.

**Work Products** (Clause 8.5):

* System design specification
* HSI specification
* Safety analysis report

### Item Integration and Testing (Clause 9)

**Objectives** (Clause 9.1): Integrate the hardware and software elements into the item. Verify that the integrated item satisfies the TSRs and system design specification.

**Inputs** (Clause 9.3):

* Developed and tested HW elements (from Part 5)
* Developed and tested SW elements (from Part 6)
* System design specification (from Clause 8)
* TSRs (from Clause 7)

**Requirements** (Clause 9.4): Integration shall follow a planned strategy (top-down, bottom-up, or incremental). Test cases shall cover the TSRs. Each test result shall show traceability to the TSR it verifies. Any deviation triggers analysis and potential design change.

**Work Products** (Clause 9.5):

* Item integration and testing report

### Safety Validation (Clause 10)

**Objectives** (Clause 10.1): Provide evidence that the safety goals are adequate and that the item, in its operational environment, achieves functional safety.

**Inputs** (Clause 10.3):

* Safety goals (from Part 3, Clause 6)
* Functional safety concept (from Part 3, Clause 7)
* Item integration and testing report (from Clause 9)

**Requirements** (Clause 10.4): Validation shall confirm that the safety goals are correct and complete, and that the item in its final configuration achieves each safety goal under the assumed operational conditions. Methods include: review, analysis, simulation, testing (at vehicle level where practicable), expert judgement.

**Work Products** (Clause 10.5):

* Safety validation report

---

## Product Development: Hardware Level (Part 5)

Hardware development focuses on the random hardware failures that can violate safety goals. It applies quantitative methods (failure rates, diagnostic coverage, architectural metrics) alongside traditional design verification.

### Specification of Hardware Safety Requirements (Clause 7)

**Objectives** (Clause 7.1): Derive hardware safety requirements from the TSRs allocated to hardware elements.

**Inputs** (Clause 7.3):

* TSRs allocated to hardware (from Part 4, Clause 7)
* HSI specification (from Part 4, Clause 8)

**Requirements** (Clause 7.4): HW safety requirements shall specify the behaviour, constraints, and properties of each hardware element needed to implement the TSRs. They shall include diagnostic coverage requirements and hardware architectural metric targets per the ASIL.

**Work Products** (Clause 7.5):

* Hardware safety requirements specification

### Hardware Design (Clause 8)

**Objectives** (Clause 8.1): Design the hardware to satisfy the hardware safety requirements. Evaluate the hardware design through safety analysis and hardware architectural metrics.

**Inputs** (Clause 8.3):

* Hardware safety requirements (from Clause 7)
* Failure rate data (IEC 62380, SN 29500, or component datasheets)

**Requirements** (Clause 8.4): The hardware design shall implement the HW safety requirements. Hardware FMEA shall be applied to classify each failure mode (single-point, residual, latent, safe). SPFM and LFM shall be computed against ASIL targets (Part 5, Tables 4–5). If targets are not met, the design shall be revised.

**Work Products** (Clause 8.5):

* Hardware design specification
* Hardware safety analysis report (FMEA)
* Hardware architectural metrics report (SPFM, LFM)

For FMEA and metrics details, see [FUSA_FMEA.md](FUSA_FMEA.md).

### Hardware Integration and Testing (Clause 10)

**Objectives** (Clause 10.1): Integrate and test the hardware elements. Verify that the hardware meets the hardware safety requirements.

**Inputs** (Clause 10.3):

* Hardware safety requirements (from Clause 7)
* Hardware design specification (from Clause 8)

**Requirements** (Clause 10.4): Integration testing shall verify the hardware against each HW safety requirement. Environmental testing (temperature, vibration, EMC) shall confirm robustness. Failure injection testing is recommended for ASIL C and D.

**Work Products** (Clause 10.5):

* Hardware integration and test report

---

## Product Development: Software Level (Part 6)

Software development applies systematic methods to prevent and detect systematic faults in safety-related software. Unlike hardware, software has no random failures — all software faults are systematic.

### Specification of Software Safety Requirements (Clause 7)

**Objectives** (Clause 7.1): Derive software safety requirements from the TSRs allocated to software elements.

**Inputs** (Clause 7.3):

* TSRs allocated to software (from Part 4, Clause 7)
* HSI specification (from Part 4, Clause 8)

**Requirements** (Clause 7.4): SW safety requirements shall specify the software's contribution to each TSR: functions, interfaces, timing constraints, diagnostic routines, and responses to detected faults. Freedom from interference between software elements of different ASILs shall be addressed.

**Work Products** (Clause 7.5):

* Software safety requirements specification

### Software Architectural Design (Clause 8)

**Objectives** (Clause 8.1): Design the software architecture to implement the software safety requirements. Ensure maintainability, testability, and freedom from interference.

**Inputs** (Clause 8.3):

* Software safety requirements (from Clause 7)

**Requirements** (Clause 8.4): The architecture shall describe: static design (components, interfaces), dynamic design (data flow, control flow, scheduling), and interaction with hardware (register access, interrupts). Architectural design principles (modularity, encapsulation, restricted access to shared resources) shall be applied per ASIL.

**Work Products** (Clause 8.5):

* Software architectural design specification

### Software Unit Design and Implementation (Clause 9)

**Objectives** (Clause 9.1): Design and implement software units that realize the architectural design. Apply coding guidelines and verification methods appropriate to the ASIL.

**Inputs** (Clause 9.3):

* Software architectural design (from Clause 8)
* Software safety requirements (from Clause 7)

**Requirements** (Clause 9.4): Software units shall be designed with restricted complexity. ASIL-dependent coding guidelines (e.g., MISRA C) shall be enforced. Each unit shall be verifiable by static analysis, unit testing, or both.

**Work Products** (Clause 9.5):

* Software unit design specification
* Source code

### Software Unit Testing and Integration Testing (Clauses 10–11)

**Objectives** (Clauses 10.1 / 11.1): Verify that each software unit implements its design correctly (unit testing). Verify that the integrated software satisfies the software architectural design and software safety requirements (integration testing).

**Inputs** (Clauses 10.3 / 11.3):

* Software unit design and source code (from Clause 9)
* Software architectural design (from Clause 8)

**Requirements** (Clauses 10.4 / 11.4): Unit testing shall achieve structural coverage targets (statement, branch, MC/DC) dependent on the ASIL. Integration testing shall verify data flow, control flow, and scheduling behaviour. Test methods include: requirements-based testing, interface testing, fault injection, and back-to-back testing.

**Work Products** (Clauses 10.5 / 11.5):

* Software unit test report
* Software integration and test report

---

## Production, Operation and Decommissioning (Part 7)

Part 7 addresses the safety activities after product development is complete.

### Production (Clause 5)

**Objectives** (Clause 5.1): Ensure that the item is manufactured in conformance with the safety-related design intent and that production processes do not introduce faults that could violate safety goals.

**Inputs** (Clause 5.3):

* Safety plan (from Part 2)
* Design specifications (from Parts 4–6)
* Safety validation report (from Part 4, Clause 10)

**Requirements** (Clause 5.4): A production control plan shall define the manufacturing steps, inspection points, and tolerances for safety-critical parameters. End-of-line tests shall verify that each produced item meets its safety requirements.

**Work Products** (Clause 5.5):

* Production control plan

### Operation, Service and Decommissioning (Clause 6)

**Objectives** (Clause 6.1): Provide information and procedures to maintain functional safety throughout the item's operational life, including service, repair, and end-of-life disposal.

**Inputs** (Clause 6.3):

* Safety plan (from Part 2)
* Functional safety concept (from Part 3)
* Field monitoring data (ongoing)

**Requirements** (Clause 6.4): The manufacturer shall provide instructions for safe operation, permissible modifications, and maintenance intervals. Field monitoring shall collect and evaluate safety-relevant data (failure reports, warranty claims, recalls). Decommissioning procedures shall address any safety risks from removing the item from service.

**Work Products** (Clause 6.5):

* Instructions for safe use and maintenance
* Field monitoring and evaluation report

---

## References

* ISO 26262-1:2018, Clause 3 — vocabulary (safety lifecycle, item, element, functional safety, safety goal, FSR, TSR, safety case, work product, confirmation measure)
* ISO 26262-2:2018, Clause 6.4.3 — safety lifecycle definition
* ISO 26262-3:2018 — concept phase (item definition, HARA, functional safety concept)
* ISO 26262-4:2018 — product development at the system level
* ISO 26262-5:2018 — product development at the hardware level
* ISO 26262-6:2018 — product development at the software level
* ISO 26262-7:2018 — production, operation, service and decommissioning
* ISO 26262-8:2018 — supporting processes (requirements management, configuration management, change management, documentation)
* ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (ASIL decomposition, dependent failure analysis)
* ISO 26262-10:2018 — guidelines on ISO 26262

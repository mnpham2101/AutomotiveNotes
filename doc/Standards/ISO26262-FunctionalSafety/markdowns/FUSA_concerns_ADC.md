# Functional Safety Concerns — Analog Sensor, ADC, and ECU

This document applies the ISO 26262 fault, failure, and hazard vocabulary to a concrete
hardware path: an analog sensor → ADC → ECU processing chain. For the definitions of fault,
failure, and their classifications, see [FUSA_fault_failure.md](FUSA_fault_failure.md). For
the hazard analysis and ASIL determination process, see [FUSA_hazard.md](FUSA_hazard.md).
For the Functional Safety Concept and FSR derivation, see
[FUSA_FunctionalSafety.md](FUSA_FunctionalSafety.md).

---

## ADC Risks as Faults (ISO 26262-1:2018, Clause 3.54)

A **fault** is an abnormal condition that can cause an element to fail. The risks in this
hardware path fall into two fault classes defined in ISO 26262-1:2018:

**Random hardware faults** (ISO 26262-1:2018, Clause 3.118) — unpredictable, probabilistic,
modelled with a failure rate:

| Fault | Element | Type |
|---|---|---|
| Permanent electrical fault on ADC input pin or internal bit-line (stuck-at-high or stuck-at-low) | ADC | Random hardware fault |
| VREF+ voltage deviation from nominal due to temperature coefficient or component aging | ADC | Random hardware fault |
| Open or short circuit on wiring between sensor output and ADC input pin | Sensor wiring | Random hardware fault |
| Degradation of SAR comparator threshold accuracy or sample-and-hold capacitor charge retention | ADC | Random hardware fault |
| DMA bus latency or CPU scheduling delay causing ADC peripheral to begin a new conversion before the previous result is retrieved | ADC / CPU interface | Random hardware fault |
| Sensing element degradation — resistive drift, membrane fatigue, contact corrosion | Sensor | Random hardware fault |

**Systematic faults** (ISO 26262-1:2018, Clause 3.165) — deterministic, caused by design
or process errors, only removed by changing the design or software:

| Fault | Element | Type |
|---|---|---|
| Incorrect channel index written to SQR3 at configuration time | Software | Systematic fault |
| No EOC status check implemented in the polling loop; or DMA not configured to transfer from the ADC result register | Software | Systematic fault |
| Application reads raw ADC result without validating it against physically plausible bounds | Software | Systematic fault |
| No mutual exclusion around ADC result register access in a multi-task context | Software | Systematic fault |

---

## Failures Associated with Sensor, ADC, and ECU

A **failure** is the termination of the ability of an element to perform a function as
required (ISO 26262-1:2018, Clause 3.50). *Failures are consequences of fault*. The failures below are grouped by element and
failure mode class.

### Analog Sensor Failures

| Failure | Failure mode class | Function terminated |
|---|---|---|
| Sensor output is fixed at a constant voltage regardless of the physical quantity being measured | Incorrect function — stuck value | Ability to transduce changes in the physical quantity into a proportional output signal |
| Sensor output deviates from the true physical quantity beyond calibration tolerance | Incorrect function — wrong magnitude | Ability to report the physical quantity with the required accuracy |
| Sensor produces no output signal | Loss of function | Ability to deliver any signal to the ADC input |
| Sensor generates an output signal in the absence of the physical quantity it is intended to measure | Unintended function | Ability to remain inactive when no physical stimulus is present |

### ADC Failures

| Failure | Failure mode class | Function terminated |
|---|---|---|
| ADC produces the same output code (maximum or minimum) for any input voltage | Incorrect function — stuck value | Ability to represent the input voltage as a varying digital code |
| ADC output is offset by a fixed error across the full input range | Incorrect function — wrong magnitude | Ability to report the input voltage with the required accuracy |
| A completed conversion result is overwritten in the result register before it is retrieved | Incorrect function — data loss | Ability to deliver every conversion result to the CPU or DMA |
| ADC does not assert EOC within the required conversion time | Loss of function | Ability to produce a conversion result within the period required by the application |
| ADC produces a conversion result from a channel other than the one required | Incorrect function — wrong source | Ability to convert the intended physical signal |

### ECU Failures

| Failure | Failure mode class | Function terminated |
|---|---|---|
| ECU produces a control output that does not correspond to the current physical state of the monitored signal | Incorrect function | Ability to generate control commands that accurately reflect the physical input |
| ECU does not detect a sensor or ADC fault and continues to operate on invalid data | Loss of function (of diagnostic) | Ability to monitor the integrity of the signal chain and identify invalid readings |
| ECU generates a control output in the absence of a valid physical stimulus | Unintended function | Ability to remain inactive when no valid input demands a response |
| ECU does not complete safe-state transition within the fault tolerant time interval | Incorrect function — timing | Ability to reach a safe state before the hazardous event can occur |

---

## Hazards Associated with Sensor, ADC, and ECU

A **hazard** is a potential source of harm caused by the item's malfunctioning behaviour at
the vehicle level (ISO 26262-1:2018, Clause 3.75). Hazards are always expressed at the
vehicle level — not at the sensor or ADC level. The failures above propagate upward through
the signal chain to produce the following vehicle-level hazards.

### Hazard Identification by Malfunction Type

Using the malfunction taxonomy from ISO 26262-3:2018, Clause 6.4.2:

**Loss of function** — the ECU produces no control output when one is required:

| Root failure | Vehicle-level hazard example |
|---|---|
| Sensor open circuit → ADC reads floating input → ECU receives invalid data | Engine overtemperature not detected → engine seizure while driving |
| ADC module fails to produce EOC → ECU uses stale value | Throttle position not updated → uncontrolled acceleration or loss of power |

**Incorrect function** — the ECU produces a wrong control output:

| Root failure | Vehicle-level hazard example |
|---|---|
| Sensor drift → ADC reads systematically low value | Coolant temperature reported lower than actual → cooling fan not activated → thermal damage / fire |
| ADC stuck-at-zero → ECU sees minimum input value always | Brake pressure sensor reads zero → ABS disables itself → loss of braking effectiveness |
| ADC offset → ECU calculates wrong actuator command | Steering torque sensor offset → electric power steering applies unintended assist torque |

**Unintended function** — the ECU produces an output when none should occur:

| Root failure | Vehicle-level hazard example |
|---|---|
| Floating ADC input (open wire) triggers threshold → ECU activates safety function | Spurious engine shutdown while vehicle is at speed |
| Software race condition reads partial ADC value above threshold | Unintended airbag enable signal generated |

### Hazardous Event Classification (Example — Coolant Temperature Sensor)

Applying ISO 26262-3:2018, Clause 6.4.3 to one representative path:

| Hazardous event | S | E | C | ASIL |
|---|---|---|---|---|
| Sensor drift causes undetected overtemperature → engine fire at highway speed | S3 | E3 | C2 | C |
| ADC stuck-at-zero disables cooling fan → thermal damage in city driving | S2 | E3 | C2 | B |
| Open-circuit sensor triggers spurious engine shutdown at speed | S2 | E3 | C2 | B |

---

## Functional Safety for Sensor, ADC, and ECU

### Safety Goals (ISO 26262-1:2018, Clause 3.139)

Safety goals are derived per hazardous event and expressed as functional objectives — not
as design decisions. Examples for this hardware path:

* **SG-1 (ASIL C):** The ECU shall detect and respond to coolant overtemperature within
  the fault tolerant time interval under all operating conditions.
* **SG-2 (ASIL B):** The ECU shall not apply actuator commands based on ADC data that
  has been identified as invalid or stale.
* **SG-3 (ASIL B):** The ECU shall not trigger safety-critical outputs in the absence of
  a valid physical stimulus from the sensor.

### Functional Safety Requirements (ISO 26262-1:2018, Clause 3.69)

FSRs are derived from the safety goals and allocated to elements. They remain
implementation-independent at this stage:

| FSR | Derived from | Allocated to |
|---|---|---|
| FSR-1: Detect sensor open-circuit or stuck-at within 50 ms | SG-1, SG-2 | ECU (ADC diagnostic software) |
| FSR-2: Validate ADC result against physical range and rate-of-change limits each conversion cycle | SG-2 | ECU (application software) |
| FSR-3: Detect ADC overrun and discard the affected result | SG-2 | ECU (MCAL / ADC driver) |
| FSR-4: Transition to safe state (disable actuator output, set DTC) within FTTI upon confirmed ADC or sensor fault | SG-1, SG-2, SG-3 | ECU (safety state machine) |
| FSR-5: Verify ADC reference voltage integrity via VREFINT self-test at each power-up and periodically during operation | SG-2 | ECU (ADC self-test software) |

### Safety Mechanisms (ISO 26262-1:2018, Clause 3.142)

Safety mechanisms are the technical solutions that implement the FSRs:

| Safety mechanism | Fault it covers | Fault classification covered |
|---|---|---|
| ADC range check (software) | Stuck-at, sensor open/short | Detected fault |
| Rate-of-change check (software) | Sensor drift, slow offset | Detected fault |
| VREFINT periodic self-test | ADC reference voltage drift | Detected fault |
| Analog watchdog (ADC_CR1 AWD) | Out-of-range ADC result | Detected fault |
| OVR flag check in ADC_SR | Conversion overrun | Detected fault |
| Dual ADC module cross-check (ADC1 vs ADC2) | ADC module-level fault | Reduces residual fault to detected fault |
| DEM fault reporting + DTC storage | All detected faults | Ensures fault is logged and reacted to |

### ASIL Requirements by Element

| Element | ASIL B requirements | ASIL C additional requirements |
|---|---|---|
| Analog sensor | Fault detection via range check and VREFINT; sensor open/short diagnosed | Dual-channel or dual-sensor measurement with cross-check |
| ADC | Software range + rate-of-change check; AWD; overrun detection; VREFINT self-test | Dual ADC modules (ADC1 + ADC2) cross-checking same physical signal |
| ECU software | FSR traceability, DEM integration, safe-state reaction within FTTI | E2E protection on ADC data path through RTE to application SWC |
| ECU hardware | Single MCU with software diagnostics sufficient | Redundant MCU or independent safety IC for ASIL D |

### Diagnostic Coverage and Fault Metrics

The fraction of faults covered by the safety mechanisms determines the fault classification
outcome (ISO 26262-5:2018, Clause 9):

* **Single-Point Fault Metric (SPFM):** fraction of single-point faults that are detected.
  ASIL B target: ≥ 90 %. ASIL C target: ≥ 97 %.
* **Latent Fault Metric (LFM):** fraction of latent faults that are detected within the
  multiple-point fault detection time interval.
  ASIL B target: ≥ 60 %. ASIL C target: ≥ 80 %.

Faults not covered by any mechanism remain as **residual faults** (ISO 26262-1:2018,
Clause 3.125) and contribute to the residual risk budget of the safety goal.

---

## ADC Risk Mitigation Methods

**Hardware mitigations:**
- **Use MCUs with multiple independent ADC modules** — two separate ADC modules (ADC1,
  ADC2) can sample the same pin simultaneously and cross-check results, covering module-level
  faults.


  | MCU family | ADC modules | Indicative ASIL capability | Source |
  |---|---|---|---|
  | STM32F411 | ADC1 only | QM–ASIL B | ST RM0383 + Safety Manual |
  | STM32F407 / F429 | ADC1, ADC2, ADC3 | QM–ASIL B | ST RM0090 + Safety Manual |
  | NXP S32K3 (S32K344) | ADC0, ADC1, ADC2 | ASIL B/D | NXP S32K3xx Safety Manual |
  | Infineon AURIX TC3xx | EVADC up to 12 groups | ASIL D | Infineon TC3xx Safety Manual |
  | Renesas RH850/P1x | ADCA0, ADCA1 | ASIL D | Renesas RH850/P1x Safety Manual |

- **External precision voltage reference** — replace VDDA-derived VREF+ with a dedicated precision-reference IC (low temperature coefficient, low load regulation). Part selection is outside ISO 26262's scope; consult the MCU Safety Manual for VREF+ accuracy requirements and qualify the chosen component against them.
- **Input protection and filtering** — RC low-pass filters and ESD clamp diodes on analog
  input traces to reject noise and transient spikes.

**Software mitigations:**
- **VREFINT self-test** — periodically convert the internal reference (IN17, ~1.21 V) and
  check the result against a known window. A result outside the window flags an ADC or
  reference fault.
- **Range check** — reject values outside the physically possible range for the sensor
  (e.g. a 0–5 V throttle sensor should never read below 0.2 V or above 4.8 V at the ADC
  input after voltage division).
- **Rate-of-change check** — flag a fault if the value changes faster than is physically
  possible between consecutive reads (e.g. coolant temperature cannot change 50 °C in one
  sample period).
- **Analog watchdog (AWD)** — configure the STM32 hardware watchdog in ADC_CR1 to trigger
  an interrupt if the result exceeds programmable thresholds. Zero CPU overhead at runtime.
- **Overrun detection** — check the OVR flag in ADC_SR to catch data loss. Clear it and
  discard the stale result.

---

## AUTOSAR Safety Mechanisms for ADC

The AUTOSAR Classic MCAL ADC driver provides several safety-related features:

- **`Adc_ReadGroup` with error return** — returns `E_NOT_OK` if the group conversion has
  not completed or the hardware reported an error. The caller must check the return value
  before using the data.
- **Group notification callbacks** — `Adc_EnableGroupNotification` enables a callback when
  a group conversion completes or when an error occurs (overrun, hardware fault). The
  application registers a handler to react within the FTTI.
- **ADC hardware self-test API** — some MCAL implementations (e.g. NXP S32K MCAL) expose
  `Adc_SelfTest()` or equivalent that runs a built-in self-test on the ADC module. The
  Safety Manual specifies how often to call it.
- **DEM integration** — the ADC driver reports detected hardware faults to DEM, which logs
  them and can trigger a safe-state transition via the safety state machine.
- **End-to-end protection (E2E)** — for ASIL C/D, the ADC result can be wrapped in an E2E
  profile (CRC + sequence counter + alive counter) before passing through the RTE to the
  application SWC. Detects data corruption, repetition, loss, and delay.
- **Configuration validation** — the AUTOSAR configuration tool (EB Tresos, Vector DaVinci)
  generates consistency checks at build time: channel-to-pin mapping, group definitions, and
  sampling times against Safety Manual requirements.

---

## ADC Fault Reporting via DEM and UDS Diagnostic Flow

The ADC driver does **not** create UDS messages or raise exceptions. The diagnostic chain
involves three AUTOSAR modules, each with a distinct role:

![ADC fault → DEM → DCM → UDS tester diagnostic flow](../assets/adc-dem-uds-flow.svg)

**Step 1 — ADC MCAL detects the fault**
The ADC driver checks hardware flags (OVR, AWD, self-test result) and calls a DEM function:
```c
Dem_SetEventStatus(ADC_E_OVERRUN, DEM_EVENT_STATUS_FAILED);
```
The event ID is configured at build time in the AUTOSAR configuration tool and mapped to a
specific DTC number.

**Step 2 — DEM processes and stores the fault**
When DEM receives `Dem_SetEventStatus(..., FAILED)`:
1. **Debounce** — a counter-based or timer-based algorithm qualifies the event as FAILED
   only after the debounce threshold is exceeded (e.g. 3 consecutive FAILED reports).
2. **Map event → DTC** — the event ID maps to a standardised DTC number. Example:
   `ADC_E_OVERRUN` → DTC `0x050196` (manufacturer-specific).
3. **Update DTC status byte** — DEM updates the 8-bit UDS status byte (ISO 14229, Annex D):
   `testFailed` (bit 0) = 1, `confirmedDTC` (bit 3) = 1, `testFailedThisOperationCycle`
   (bit 1) = 1.
4. **Capture freeze frame** — ECU state at fault time (engine RPM, vehicle speed, ADC value,
   supply voltage) is stored alongside the DTC.
5. **Store in NvM** — DTC status, freeze frame, and occurrence counter are persisted to
   non-volatile memory via NvM to survive power cycles.

**Step 3 — DCM serves the DTC to the external tester**
DCM waits for a request from an external tester (CANoe, INCA, workshop scan tool) via
OBD-II / CAN. The tester sends UDS Service 0x19 (`ReadDTCInformation`). DCM queries DEM,
formats the UDS response, and returns it through the communication stack.

**Summary of responsibilities:**

| Module | Layer | Role | Creates UDS? |
|---|---|---|---|
| ADC MCAL driver | MCAL | Detects fault, calls `Dem_SetEventStatus()` | No |
| DEM | BSW Services | Debounces, qualifies, stores DTC + freeze frame in NvM | No |
| DCM | Communication | Responds to tester's UDS 0x19 request with DTC data from DEM | Yes |
| Tester | External | Sends UDS 0x19 request via CAN, displays DTCs to technician | Sends the request |

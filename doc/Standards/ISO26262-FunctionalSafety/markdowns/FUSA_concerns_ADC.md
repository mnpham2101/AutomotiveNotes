# Functional Safety Concerns for ADC in Embedded Systems

## ADC Risks in Safety-Critical Systems

Risks fall into two categories — hardware faults and software faults.

**Hardware faults:**
- **Stuck-at fault** — an ADC input pin or internal bit is permanently high or low, returning 0 or 4095 regardless of actual voltage.
- **Reference voltage drift** — VREF+ degrades due to temperature, aging, or poor decoupling, causing all readings to scale incorrectly.
- **Open/short on input wiring** — the cable or PCB trace between the sensor and the ADC pin breaks (open → floating → random values) or shorts to VDD/GND (→ stuck at rail).
- **ADC module failure** — the SAR comparator or sample-and-hold capacitor degrades, producing results with increasing offset or noise.
- **Overrun / data loss** — a new conversion completes before the CPU or DMA reads the previous result; `DR` is silently overwritten and one reading is lost.

**Software faults:**
- **Wrong channel selected** — a bug writes the wrong channel number into `SQR3`, so the ADC reads the wrong pin.
- **Missed EOC** — the CPU fails to poll `EOC` or the DMA transfer stalls; stale data is used for a control decision.
- **No range validation** — the application uses the raw ADC value without checking whether it is physically plausible (e.g. a temperature sensor reading −40°C in a 25°C environment).
- **Race condition** — in multi-task RTOS systems, two tasks read `ADC1->DR` concurrently; one gets a partial or stale value.

---

## ADC Risk Mitigation Methods

**Hardware mitigations:**
- **Use MCUs with multiple independent ADC modules** — two separate ADC modules (ADC1, ADC2) can sample the same pin simultaneously and cross-check results in hardware or software. MCUs designed for safety-critical applications provide this:

  | MCU family | ADC modules | Target ASIL | Notes |
  |---|---|---|---|
  | STM32F411 | ADC1 only | QM–ASIL-B | Single module, limited safety features |
  | STM32F407/F429 | ADC1, ADC2, ADC3 | QM–ASIL-B | Triple ADC with dual/triple interleave mode |
  | NXP S32K3 (S32K344) | ADC0, ADC1, ADC2 | ASIL-B/D | Independent modules with hardware self-test |
  | Infineon AURIX TC3xx | EVADC with up to 12 groups | ASIL-D | Built-in redundancy comparator, hardware plausibility |
  | Renesas RH850/P1x | ADCA0, ADCA1 | ASIL-D | Dual ADC with diagnostic voltage source |

- **External precision voltage reference** — replace VDDA-derived VREF+ with a dedicated IC (e.g. LM4040, REF3033) that has low temperature drift and load regulation.
- **Input protection and filtering** — add RC low-pass filters and ESD clamp diodes on analog input traces to reject high-frequency noise and transient spikes.

**Software mitigations:**
- **Internal reference self-test** — periodically convert VREFINT (IN17, ~1.21 V) and check the result against a known window. A result outside the window means the ADC or its reference is faulty.
- **Range check** — reject values outside the physically possible range for the sensor (e.g. a 0–5 V throttle sensor should never read below 0.2 V or above 4.8 V at the ADC input after voltage division).
- **Rate-of-change check** — flag a fault if the value jumps more than is physically possible between consecutive reads (e.g. a coolant temperature cannot change 50°C in one sample period).
- **Analog watchdog (AWD)** — configure the STM32 hardware watchdog in `ADC_CR1` to trigger an interrupt if the result exceeds programmable thresholds. This is a zero-CPU-overhead fault detector.
- **Overrun detection** — check the `OVR` flag in `ADC_SR` to catch data loss. Clear it and discard the stale result.

---

## ISO 26262 ASIL Classification for ADC

ISO 26262 assigns an **ASIL level** (A through D) to each safety goal based on severity, probability, and controllability. The ASIL level determines the depth of fault detection and redundancy required for ADC.

**ASIL QM (no safety requirement)**
- No specific ADC safety mechanism required.
- Example: interior ambient light sensor, infotainment volume knob.

**ASIL-A / ASIL-B**
- **Single ADC module** (e.g. ADC1 on STM32F411) is acceptable.
- Required mitigations:
  - Periodic VREFINT self-test to verify ADC accuracy.
  - Software plausibility checks (range, rate-of-change).
  - Analog watchdog for critical channels.
  - `OVR` overrun detection.
- Example: rain sensor gain, seat heater temperature.

**ASIL-C**
- **Dual-channel measurement on the same ADC module** — read the same physical signal through two different ADC channels (e.g. IN1 and IN4 both wired to the sensor output through separate traces). Compare results in software; a disagreement beyond a threshold (e.g. ±20 LSB) triggers a fault. This catches input wiring faults and channel-specific stuck-at faults, but does **not** catch a whole-module failure (reference drift, SAR failure) because both channels share the same ADC hardware.
- **Dual ADC modules** — if the MCU has ADC1 and ADC2 (e.g. STM32F407, NXP S32K344), sample the same pin on both modules simultaneously. Cross-check results. This catches module-level faults because the two ADC modules have independent SAR circuits and sample-and-hold capacitors. Only the reference voltage (VREF+) may still be shared — verify with VREFINT self-test.
- Example: throttle position sensor, steering angle sensor.

**ASIL-D**
- **Redundant MCUs** — two separate MCUs (possibly different vendors/architectures for hardware diversity) each perform ADC on the same sensor independently. A supervisor compares the two MCU outputs; disagreement triggers a safe state. This is the strongest defence because nothing is shared — not the ADC module, not the CPU, not the reference, not the software.
- **Hardware diversity** — ASIL-D often requires that the two measurement paths are not just redundant but architecturally different (e.g. one MCU uses a SAR ADC, the other uses a sigma-delta ADC, or one is an MCU and the other is a dedicated analog safety IC like TI TPS65381).
- Example: brake pressure sensor, electric power steering torque sensor, battery management cell voltage.

Summary table:

| ASIL | Redundancy level | What it catches | What it misses |
|---|---|---|---|
| A–B | Single ADC module + software checks | Channel stuck-at, out-of-range, overrun, slow drift (via VREFINT) | Simultaneous multi-bit fault in SAR |
| C | Dual channels (same module) or dual ADC modules (ADC1 + ADC2) on same MCU | Wiring fault, channel-specific fault, module-level fault (if dual modules) | Common-cause failure: shared VREF+, shared die, shared power supply |
| D | Dual MCUs or MCU + independent safety IC | All single-point faults including MCU-level failure | Common-cause sensor failure (mitigated by dual sensors) |

---

## AUTOSAR Safety Mechanisms for ADC

The AUTOSAR Classic MCAL ADC driver provides several safety-related features:

- **`Adc_ReadGroup` with error return** — returns `E_NOT_OK` if the group conversion has not completed or the hardware reported an error. The caller must check the return value before using the data.
- **Group notification callbacks** — `Adc_EnableGroupNotification` enables a callback when a group conversion completes or when an error occurs (overrun, hardware fault). The application registers a handler to react within the FTTI.
- **ADC hardware self-test API** — some MCAL implementations (e.g. NXP S32K MCAL) expose `Adc_SelfTest()` or equivalent that runs a built-in self-test on the ADC module (converting internal references and checking the result). The Safety Manual specifies how often to call it.
- **DEM (Diagnostic Event Manager) integration** — the ADC driver reports detected hardware faults to DEM, which logs them and can trigger a safe-state transition via the safety state machine.
- **End-to-end protection (E2E)** — for ASIL-C/D, the ADC result can be wrapped in an E2E profile (CRC + sequence counter + alive counter) before passing it through the RTE to the application SWC. This detects data corruption, repetition, loss, and delay in the communication path between the ADC driver and the consumer.
- **Configuration validation** — the AUTOSAR configuration tool (EB Tresos, Vector DaVinci) generates consistency checks at build time: channel-to-pin mapping matches the MCU datasheet, group definitions do not exceed hardware limits, and sampling times meet the Safety Manual requirements.

---

## ADC Fault Reporting via DEM and UDS Diagnostic Flow

The ADC driver does **not** create UDS messages or raise exceptions. The diagnostic chain involves three AUTOSAR modules, each with a distinct role:

![ADC fault → DEM → DCM → UDS tester diagnostic flow](../assets/adc-dem-uds-flow.svg)

**Step 1 — ADC MCAL detects the fault**
The ADC driver checks hardware flags (`OVR`, `AWD`, self-test result) and calls a DEM C function:
```c
Dem_SetEventStatus(ADC_E_OVERRUN, DEM_EVENT_STATUS_FAILED);
```
This is a direct function call, not a message or interrupt. The event ID (`ADC_E_OVERRUN`) is configured at build time in the AUTOSAR configuration tool (EB Tresos / DaVinci) and mapped to a specific DTC number.

**Step 2 — DEM processes and stores the fault**
DEM (Diagnostic Event Manager) is the central fault database in the ECU. When it receives `Dem_SetEventStatus(..., FAILED)`:
1. **Debounce** — DEM applies a debounce algorithm (counter-based or timer-based) to avoid reacting to transient glitches. The event is qualified as FAILED only after the debounce threshold is exceeded. For example, a counter-based debounce may require 3 consecutive FAILED reports before the DTC is confirmed.
2. **Map event → DTC** — the event ID is mapped to a standardised DTC (Diagnostic Trouble Code) number. Example: `ADC_E_OVERRUN` → DTC `0x050196` (manufacturer-specific). The mapping is defined at configuration time.
3. **Update DTC status byte** — DEM updates the 8-bit UDS status byte (ISO 14229 Annex D) for this DTC. Key bits: `testFailed` (bit 0) = 1, `confirmedDTC` (bit 3) = 1 after debounce, `testFailedThisOperationCycle` (bit 1) = 1.
4. **Capture freeze frame** — DEM snapshots the ECU state at fault time (engine RPM, vehicle speed, ADC value, supply voltage, etc.) and stores it alongside the DTC.
5. **Store in NvM** — the DTC status, freeze frame, and occurrence counter are persisted to non-volatile memory via NvM so they survive power cycles.

**Step 3 — DCM serves the DTC to the external tester**
DCM (Diagnostic Communication Manager) does **not** actively push DTCs. It waits for a **request** from an external diagnostic tester (e.g. CANoe, INCA, a workshop scan tool) connected via OBD-II / CAN.

The tester sends a UDS request:
- **Service 0x19** (`ReadDTCInformation`) — "give me all confirmed DTCs" or "give me the freeze frame for DTC 0x050196".

DCM receives the request through the communication stack (`CAN driver → CanIf → CanTp → PduR → DCM`), queries DEM for the matching DTCs and their data, formats the UDS response, and sends it back through the same stack to the tester.

**Summary of responsibilities:**

| Module | Layer | Role | Creates UDS? |
|---|---|---|---|
| ADC MCAL driver | MCAL | Detects fault, calls `Dem_SetEventStatus()` | No |
| DEM | BSW Services | Debounces, qualifies, stores DTC + freeze frame in NvM | No |
| DCM | Communication | Responds to tester's UDS 0x19 request with DTC data from DEM | Yes — formats the UDS response |
| Tester | External | Sends UDS 0x19 request via CAN, displays DTCs to technician | Sends the UDS request |

The ADC driver's only job is to call one C function when it detects a problem. Everything else — debouncing, storage, persistence, and serving the data to external tools — is handled by DEM and DCM.

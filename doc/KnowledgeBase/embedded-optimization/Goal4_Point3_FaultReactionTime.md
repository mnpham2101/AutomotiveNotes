# Is it fast enough to be safe? The fault reaction time problem

## The problem in one sentence

**A safety mechanism must detect a fault and reach a safe state before the fault can cause harm, so its detection and reaction times belong in the timing budget, even when every task meets its own deadline.**

## The time intervals

ISO 26262-1:2018 defines these terms. The wording below is a summary.

| Term | Meaning |
| --- | --- |
| **FTTI**, fault tolerant time interval | Minimum time from a fault to a possible hazardous event, if no safety mechanism acts [1] |
| **FDTI**, fault detection time interval | Time from the fault until it is detected [1, 2] |
| **FRTI**, fault reaction time interval | Time from detection until the safe state is reached [1, 2] |

The safety mechanism is fast enough only if:

```
FDTI + FRTI ≤ FTTI          (with a margin)
```

- The FTTI comes from the hazard analysis of the vehicle function. It is not a software choice.
- The software must show that its detection and reaction fit inside it.
- ISO 26262 asks to identify and divide the FTTI, but gives little guidance on how [3].

## The project's watchdog, step by step

The software watchdog checks every 100 ms that each sensor sent at least one sample ([1.23](<../stm-tutorials/1.23 stm_f411_watchdog.md>)).

| Time | Event | Alive count in the window |
| --- | --- | --- |
| 0 ms | Window k starts | 0 |
| 1 ms | Sample arrives | 1 |
| 2 ms | **Sensor fails** | 1 |
| 100 ms | End of window k: count is 1, so "alive" | — |
| 100–200 ms | Window k + 1: no sample | 0 |
| 200 ms | End of window k + 1: count is 0, so **silent** | — |
| 200 ms + a few µs | Output driven low in the same interrupt | — |

- **FDTI:** up to 2 windows, almost **200 ms**, not 100 ms. The project states this: "between one and two windows, 100–200 ms" ([1.23](<../stm-tutorials/1.23 stm_f411_watchdog.md>)).
- **FRTI:** a few microseconds, because `chan_hold_safe()` drives the pin in the TIM3 interrupt ([1.23.1](<../stm-tutorials/1.23.1 stm_f411_watchdog_sw.md>)).
- So the safe state is reached at most about 200 ms after the fault.

## When the budget does not fit

Suppose the FTTI of a function is 150 ms.

- 200 ms > 150 ms. The watchdog is too slow, although every task meets its own deadline.
- **Shorter window?** It needs `2 × W ≤ 150 ms`, so `W ≤ 75 ms`. But the window must be longer than the slowest sensor period, 60 ms for the sonar. With only 15 ms of margin, a healthy sonar can flip between `SILENT` and `RECOVERED` ([1.23](<../stm-tutorials/1.23 stm_f411_watchdog.md>) troubleshooting).
- **Better: a time-out per channel**, matched to its own period. The time stamp check from [the silent loss problem](Goal2_Point5_SampleLoss.md) flags the IMU after 15 ms (1.5 periods at 100 Hz).

| Detection method | FDTI for the IMU | FDTI for the sonar |
| --- | --- | --- |
| One 100 ms window for all channels | up to 200 ms | up to 200 ms |
| Time-out of 1.5 periods per channel | 15 ms | 90 ms |

## Low-criticality code must not interfere

ISO 26262-6 calls this **freedom from interference**. Its Annex D groups the faults into three types: timing and execution, memory, and exchange of information [4, 5].

| Type | Example in this project | Protection |
| --- | --- | --- |
| Timing and execution | A 5.2 ms log line sent by polling delays the IMU processing | Logger at the lowest priority; DMA for the UART; drop lines instead of waiting ([1.16.3](<../stm-tutorials/1.16.3 stm_f411_uart_logger_ring.md>)) |
| Memory | A logging bug writes past the ring and changes channel data | Bounds checks; MPU regions on larger designs |
| Exchange of information | A torn or lost sample reaches the control output | Ownership flag, sequence number, time stamp ([the torn sample problem](Goal2_Point2_TornSample.md)) |

## Put safety in the timing budget

Add the safety chain as a line in the budget, like any task:

| Chain | Detection | Reaction | Total | FTTI | Margin |
| --- | --- | --- | --- | --- | --- |
| Sensor silent → output safe | 200 ms | < 0.1 ms | 200 ms | from the hazard analysis | must be > 0 |
| MCU stuck → reset (IWDG) | 340–940 ms timeout | Reset and start-up time | measure | from the hazard analysis | must be > 0 |

The IWDG timeout range comes from the LSI tolerance of 17 to 47 kHz in the data sheet ([1.23](<../stm-tutorials/1.23 stm_f411_watchdog.md>)).

## Checklist

1. What is the FTTI for each safety-relevant function?
2. What is the worst detection time, counting the full window alignment, not the average?
3. What is the worst reaction time to the safe state?
4. Is `FDTI + FRTI` below the FTTI with a margin?
5. Can any lower-criticality code delay or corrupt the safety path?

## References

1. ISO, *ISO 26262-1:2018, Road vehicles — Functional safety — Part 1: Vocabulary*. Definitions of FTTI, FDTI and FRTI. The definitions were checked through secondary sources only: the FTTI wording through an SAE paper and a technical article; the FDTI and FRTI meaning and their relation through an engineering blog.
2. Engineering blog summary of FTTI, FDTI and FRTI. [Link](https://nvdungx.github.io/FUSA-FTTI)
3. SAE International, *A Fault Tolerant Time Interval Process for Functional Safety Development*, SAE paper 2019-01-0110. [Link](https://saemobilus.sae.org/content/2019-01-0110)
4. ISO, *ISO 26262-6:2018, Part 6: Product development at the software level*, Annex D, freedom from interference between software elements. Checked through secondary sources only.
5. TASKING, *Freedom from Interference*, white paper part 1. [PDF](https://resources.tasking.com/sites/default/files/2021-02/TASKING-Whitepaper-Freedom-from-Interference-Pt-1_WEB.pdf)

The ISO standards are paid documents and were not read directly. Confirm the exact definitions in a licensed copy before using them in a safety case. The watchdog timing comes from the project tutorials linked in the text.

---

**Back to:** [Goal 4: Balance determinism and low latency](understand-deeper-from-config-to-optimization.md#goal-4-balance-determinism-and-low-latency)

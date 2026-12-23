# Which limit matters? The dominant constraint problem

## The problem in one sentence

**Many limits apply at the same time, but only the one you reach first sets the performance, so improving any other one costs effort and changes almost nothing.**

## Constraint and dominant constraint

| | Performance constraint | Dominant constraint |
| --- | --- | --- |
| Meaning | Any limit the design must respect | The limit reached first |
| How many | Many | One at a time, for a given load |
| Example | SPI clock ≤ 1 MHz, CPU load < 100%, SRAM 128 KB | At 1 kHz: CPU time of the IMU task |

## Why improving the wrong one does not help

Amdahl's law [1]: if a part `p` of the total time is made `s` times faster, the overall speed-up is

```
speed-up = 1 / ((1 − p) + p / s)
```

The part you did not improve sets the limit.

**Example: one IMU sample at 100 Hz.** Budget from [Goal 3](understand-deeper-from-config-to-optimization.md#goal-3-ensure-rtos-determinism) *(task wake-up and calculation illustrative)*.

| Stage | 16 MHz, SPI 1 MHz | 100 MHz, one SPI clock | 100 MHz, two SPI clocks |
| --- | --- | --- | --- |
| Interrupt and DMA start | 2 µs | 0.3 µs | 0.3 µs |
| SPI burst, 15 bytes | 120 µs | **154 µs** (0.781 MHz) | 9.6 µs (12.5 MHz) |
| Complete interrupt and copy | 2 µs | 0.3 µs | 0.3 µs |
| Task wake-up | 20 µs | 3.2 µs | 3.2 µs |
| Calculation and output | 300 µs | 48 µs | 48 µs |
| **Total** | **444 µs** | **206 µs** | **61 µs** |
| Speed-up | 1× | 2.2× | 7.2× |

- CPU stages are scaled by 16/100. This is optimistic: it ignores flash wait states, which the ART accelerator hides only partly.
- A CPU 6.25 times faster gives only 2.2 times faster samples. The SPI burst now takes 75% of the time and has become dominant. It even got slower, because of the prescaler steps ([the prescaler resolution problem](Goal2_Point1_PrescalerResolution.md)).
- Only after the SPI clock is fixed does the CPU speed-up show.

## How to find the dominant constraint

1. **List** every shared resource: CPU, each bus, DMA, memory, and each physical limit of a sensor.
2. **Calculate** the load of each one at the target rate.
3. **Pick** the highest. That is the candidate.
4. **Predict** what happens if you change the load on it.
5. **Change** the load and measure. If the result moves as predicted, the candidate is confirmed. If not, a resource is missing from the list.

**Step 2 for the project** (CPU times illustrative):

| Resource | Load at 100 Hz | Load at 1 kHz | Calculation |
| --- | --- | --- | --- |
| CPU, IMU task (1.0 ms per sample) | 10% | **100%** | 1.0 ms × rate |
| SPI1 bus (120 µs per sample) | 1.2% | 12% | 120 µs × rate |
| UART log | 3.1% | 3.1% | Paced every 500 ms; independent of IMU rate |
| SRAM, 8-sample queue | 192 bytes | 192 bytes | 8 × 24 bytes |

At 1 kHz the CPU is dominant, not the SPI bus.

**Step 5, an example test.** Halve the SPI clock at 100 Hz. Prediction: each sample takes 120 µs longer, and nothing else changes. If the end-to-end time grows by much more than 120 µs, something else is waiting on SPI.

## Typical situations

| Situation | Dominant constraint | What does not help |
| --- | --- | --- |
| Sonar should react sooner | Physics: the HC-SR04 data sheet advises a measurement cycle of over 60 ms [2] | A faster interrupt handler |
| IMU rate raised at 1 MHz SPI | SPI wire time: 12% at 1 kHz, 96% at 8 kHz | A faster CPU |
| Two long log lines sent by polling | CPU blocked by UART | A higher IMU priority alone, if the main loop still does the processing |
| Neural network added to IMU data | Probably SRAM or CPU time; measure first | A faster SPI clock |

## After the fix, another constraint becomes dominant

Removing one limit moves the bottleneck. Plan the chain:

| Step | Change | Next dominant constraint |
| --- | --- | --- |
| 1 | IMU at 1 kHz, CPU at 16 MHz | CPU: 100% |
| 2 | Check the FPU is used, shorten the calculation | Still CPU, but lower |
| 3 | Raise the CPU to 100 MHz | SPI: prescaler gives 0.781 MHz |
| 4 | Two SPI clocks (12.5 MHz for data reads) | Interrupt and task overhead per sample |
| 5 | Read several samples per burst from the sensor FIFO | Memory and data age |

**Done when** you can name the dominant constraint with a number, and say which one comes next.

## References

1. G. M. Amdahl, *Validity of the single processor approach to achieving large scale computing capabilities*, AFIPS Spring Joint Computer Conference, 1967, pp. 483–485.
2. Elecfreaks / Handson, *HC-SR04 Ultrasonic Ranging Module* data sheet: "we suggest to use over 60ms measurement cycle". [PDF copy](https://cse.unl.edu/~jfalkinburg/cse_courses/2019/236/HC-SR04.pdf)

Reference 1 is the original source of Amdahl's law; it was not re-read here. Reference 2 was checked through search extracts only. The tables are calculations from the project's figures.

---

**Back to:** [Goal 4: Balance determinism and low latency](understand-deeper-from-config-to-optimization.md#goal-4-balance-determinism-and-low-latency)

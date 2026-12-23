# What adds delay? The hidden latency problem

## The problem in one sentence

**The wire time is easy to calculate, but the total delay also includes waiting that does not show in the data path.**

## One IMU sample, stage by stage

STM32F411 at 16 MHz, SPI at 1 MHz, 100 Hz. Values are calculated or design estimates from [1.18.2](<../stm-tutorials/1.18.2 stm_f411_imu_spi_dma_burst.md>), not measurements.

| Stage | Typical | What can make it longer |
| --- | --- | --- |
| INT edge to first instruction of the handler | about 1 µs | Higher or equal priority handler running; interrupts disabled |
| Handler to chip-select low and DMA start | about 1 µs | Flash wait states |
| SPI burst of 15 bytes | 120 µs | A slower SPI clock |
| Complete interrupt, chip-select high, copy | about 2 µs | Same as for the first handler |
| Waiting for the main loop | tens of µs | **A blocking call, such as a 5.2 ms log line** |
| Processing and output | Measure it | Floating point without FPU, preemption |

The largest and least stable item is usually the wait for the consumer, not the hardware.

## The sources

| Source | Delay | How to limit it |
| --- | --- | --- |
| Interrupt entry | At most 12 cycles with zero-wait-state memory [1], so 0.75 µs at 16 MHz | Fixed by the core; more if a floating-point context is stacked without lazy stacking |
| Higher-priority interrupts | Sum of their execution times | Short handlers; priority by deadline |
| Equal-priority interrupt already running | One handler time | It cannot be preempted |
| Code that disables interrupts | Length of the longest section | Keep sections short; `BASEPRI` instead of `PRIMASK` |
| DMA set-up and chip-select | A few register writes | Configure streams once; reload only the count |
| Bus contention | A few cycles per access | Avoid large memory-to-memory copies at the same time |
| Flash wait states | 0 at 16 MHz; 3 at 100 MHz and 3.3 V [2] | Enable the ART accelerator |
| Task switching with an RTOS | Measure it | Fewer wake-ups; correct task priority |
| Sensor's own filter | Depends on the filter setting | Check the sensor datasheet |

In this project, only TIM2 (priority 2) can preempt the IMU handlers (priority 3). See [1.17](<../stm-tutorials/1.17 stm_f411_data_path_architecture.md>).

## How to add them up

```
worst delay = blocking + own work + work of everything with higher priority
```

- Use the **worst** value of each item, not the typical one.
- The full calculation is in [Goal 3](understand-deeper-from-config-to-optimization.md#goal-3-ensure-rtos-determinism).

## How to measure

| Method | How | Good for |
| --- | --- | --- |
| Logic analyser | Watch INT, chip-select and a spare GPIO set by the code | End-to-end time, jitter |
| Cycle counter `DWT->CYCCNT` | Read it at two points | Execution time of one function or handler |

```c
CoreDebug->DEMCR |= CoreDebug_DEMCR_TRCENA_Msk;
DWT->CYCCNT = 0U;
DWT->CTRL  |= DWT_CTRL_CYCCNTENA_Msk;

uint32_t start = DWT->CYCCNT;
imu_process(&s);
uint32_t cycles = DWT->CYCCNT - start;     /* includes any preemption */
if (cycles > worst)
    worst = cycles;
```

- Run long enough and under load. Keep the maximum.
- A measured maximum is not a proven worst case.

## References

1. Arm, *Cortex-M4 Technical Reference Manual r0p1*, Interrupt latency. [Link](https://support.arm.com/documentation/100166/0001/Programmers-Model/Exceptions/Interrupt-latency)
2. STMicroelectronics, *RM0383 STM32F411xC/E Reference Manual*, §3.4 flash read latency. [PDF](https://www.st.com/resource/en/reference_manual/rm0383-stm32f411xce-advanced-armbased-32bit-mcus-stmicroelectronics.pdf)

---

**Back to:** [Goal 2: Configure for correct data flow](understand-deeper-from-config-to-optimization.md#goal-2-configure-for-correct-data-flow)

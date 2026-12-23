# Who gets how much? The unbudgeted resource problem

## The problem in one sentence

**Each component can be fine on its own, but the CPU, the buses and the memory are shared, so without a budget the total is only discovered when the integrated system fails.**

## Why it happens

- Each driver is tested alone. Its owner sees 2% CPU and says "fine".
- Nobody adds the 2% figures, the stacks and the bus time together.
- The first full test runs late in the project. A missed deadline then has many possible causes and no owner.

Automotive SPICE expects the opposite. The software architecture must define "the dynamic behavior and resource consumption objectives of the software elements" [1, SWE.2 outcome 4]:

- **SWE.2.BP4:** describe dynamic behavior, including tasks, interrupts and time slices, considering "potential loads on the target" [1].
- **SWE.2.BP5:** "Determine and document the resource consumption objectives for all relevant elements of the software architectural design" [1].
- **SWE.5.BP3:** integration tests may check "the compliance to resource consumption objectives of interfaces" [1].

## What to budget

| Resource | Unit | How to calculate | How to measure |
| --- | --- | --- | --- |
| CPU time | % load | `Σ C/T` over all tasks and interrupts | Idle-task counter, cycle counter |
| Response time | ms per chain | `R ≤ D` (see [the worst response time problem](Goal3_Point5_WorstResponseTime.md)) | Logic analyser, GPIO marks |
| Bus time | % per bus | Bytes × bit time / period | Logic analyser on the wire |
| DMA streams | count | Ownership table | — |
| Interrupt levels | count | Priority table | — |
| SRAM | bytes | Static data + stacks + queues + heap | Map file, stack high-water marks |
| Flash | bytes | Code + constants per region | Map file |

## The project's budget

STM32F411 at 16 MHz, IMU at 100 Hz. CPU times are *(illustrative)*; everything else is calculated or taken from the project.

| Resource | Capacity | Used | Load | Source |
| --- | --- | --- | --- | --- |
| CPU | 100% | 12.9% | 12.9% | Task table in Goal 4 |
| SPI1 bus | 10 ms per sample | 120 µs | 1.2% | 15 bytes at 1 MHz |
| UART log | 11,520 bytes/s at 115200 baud | 3 lines × 60 bytes per 500 ms = 360 bytes/s | 3.1% | Log pacing in [1.17](<../stm-tutorials/1.17 stm_f411_data_path_architecture.md>) |
| DMA streams | 8 on DMA1, 8 on DMA2 [2] | 2 + 2 | 25% | Ownership table in 1.17 |
| Interrupt levels | 16 [3] | 6 in use, 0 and 1 kept free | 38% | [1.13](<../stm-tutorials/1.13 stm_f411_multisensor_ecu_overview.md>) |
| SRAM | 128 KB [4] | about 9.2 KB with an RTOS | 7% | [The run-time allocation problem](Goal3_Point3_RuntimeAllocation.md) |
| Application flash | 352 KB, sectors 2–6 | Measure from the map file | — | [1.13](<../stm-tutorials/1.13 stm_f411_multisensor_ecu_overview.md>) |

- UART: 115200 baud with 10 bits per byte (8N1) gives 11,520 bytes/s.
- At 100 Hz, nothing is near its limit. The same table at 1 kHz shows the CPU at about 100% for the IMU task alone. See [the dominant constraint problem](Goal4_Point2_DominantConstraint.md).

## Keep a reserve

- Later features will need CPU time and memory. A system that starts at 95% cannot grow.
- **Decide the reserve at the start**, as a number in the architecture. For example: CPU load at most 70%, SRAM at most 75%, every chain at most 50% of its deadline.
- These limits are project choices, not standard values. Write down why you chose them.
- A reserve that is not written down is used up silently by the first feature that needs it.

## Give each line an owner

| Column | Why |
| --- | --- |
| Owner | Someone must react when the value grows |
| Budget | The allowed value, agreed at design time |
| Calculated | From the design: shows the expectation |
| Measured | From the target: shows the truth |
| Date and build | A budget without a build number is not evidence |

Update the measured column at each release, under the worst load you can create. A change in the measured value that nobody expected is a finding, even if it is still under budget.

## Memory budget: three traps

| Trap | Effect | Fix |
| --- | --- | --- |
| Only static data counted | Stacks and heap are missing from the map summary | Add stacks and queues as separate lines |
| Stack sized by guess | Overflow under rare nesting | Measure the high-water mark under worst load |
| Fragmented heap | Free memory exists, allocation still fails | Allocate only at start-up |

## Checklist

1. Is there one table with all shared resources?
2. Does every line have a budget, a calculated value, a measured value and an owner?
3. Is the reserve written down with a reason?
4. Was the measured column updated for this build, under worst load?

## References

1. VDA QMC, *Automotive SPICE Process Assessment / Reference Model, version 3.1*, 2017-11-01. SWE.2 outcome 4; SWE.2.BP4, SWE.2.BP5; SWE.5.BP3 note 2. [PDF](https://vda-qmc.de/wp-content/uploads/2023/02/Automotive_SPICE_PAM_31_EN.pdf)
2. STMicroelectronics, *RM0383 STM32F411xC/E Reference Manual, Rev 4*, §9 DMA controller: two controllers with eight streams each. [PDF](https://www.st.com/resource/en/reference_manual/rm0383-stm32f411xce-advanced-armbased-32bit-mcus-stmicroelectronics.pdf) · [local copy](../stm-tutorials/official-docs/rm0383-stm32f411xce-advanced-armbased-32bit-mcus-stmicroelectronics.pdf)
3. STMicroelectronics, *PM0214 STM32 Cortex-M4 MCUs and MPUs programming manual, Rev 10*, §4.3.7: bits [7:4] of each priority field implemented. [PDF](https://www.st.com/resource/en/programming_manual/pm0214-stm32-cortexm4-mcus-and-mpus-programming-manual-stmicroelectronics.pdf) · [local copy](../stm-tutorials/official-docs/pm0214-stm32-cortexm4-mcus-and-mpus-programming-manual-stmicroelectronics.pdf)
4. STMicroelectronics, *STM32F411xC/E data sheet, DS10314 Rev 8*. Features: 128 Kbytes of SRAM, up to 512 Kbytes of flash. [PDF](https://www.st.com/resource/en/datasheet/stm32f411ce.pdf) · [local copy](../stm-tutorials/official-docs/DS10314_stm32f411ce.pdf)

References 1–4 were checked in the documents themselves.

---

**Back to:** [Goal 4: Balance determinism and low latency](understand-deeper-from-config-to-optimization.md#goal-4-balance-determinism-and-low-latency)

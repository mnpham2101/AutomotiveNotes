# Study Roadmap — Embedded Architect and AI on Chip

## Purpose

- Goal: grow from writing embedded code to **making and defending system-level decisions**.
- Starting point: C/C++ and STM32F411 experience, as in the [stm-tutorials](../stm-tutorials/).

The roadmap has two parts:

| Part | Levels | Focus |
| --- | --- | --- |
| The embedded system | 0–3 | Measure it, move data without loss, meet deadlines, survive overload, then move to bigger chips |
| AI on the chip | 4–7 | Add a model to that system, judged by four aspects: **latency, performance, memory, security** |

Lvl 1–3 follow the six goals of [From Configuration to Optimization](understand-deeper-from-config-to-optimization.md). That document works out each goal on the STM32F411 project, with numbers. This roadmap keeps a short summary of each goal, the readings, the exercises, and what changes beyond that board.

One idea runs through every level:

> **Mechanism → cost → system effect → design decision**
>
> Example: DMA shares the bus with the CPU → the CPU sometimes waits → the control loop jitters → place buffers and set priorities so the deadline still holds.

This way of thinking is called **mechanical sympathy**: creating software that suits the hardware it runs on [1].

**How to read this document**

- `[n]` marks a claim or reading backed by a source in [References](#references).
- A **details** link leads to a goal or a problem file of *From Configuration to Optimization*. The claims there carry their own references.
- In Lvl 1–3, goal numbers are the same as in that document. In the other levels, goals are numbered per level.
- Text without a number or a link is general engineering knowledge or a recommendation. The level order, exercises and "Done when" checks are recommendations, not an industry standard.
- Numbers from papers apply to the hardware and models in those papers. Measure your own.

## Roadmap at a glance

| Level | Theme | Main question | Goals in the deep dive | Hardware |
| --- | --- | --- | --- | --- |
| 0 | Measure | How long does it really take, at worst? | Used by all | STM32F411 |
| 1 | Data movement | Who moves the data, and does every sample arrive? | [1](understand-deeper-from-config-to-optimization.md#goal-1-understand-the-system-mechanism), [2](understand-deeper-from-config-to-optimization.md#goal-2-configure-for-correct-data-flow) | STM32F411 |
| 2 | Timing under load | Is it on time, and what happens when it is not? | [3](understand-deeper-from-config-to-optimization.md#goal-3-ensure-rtos-determinism), [4](understand-deeper-from-config-to-optimization.md#goal-4-balance-determinism-and-low-latency), [5](understand-deeper-from-config-to-optimization.md#goal-5-stay-correct-under-overload-and-faults) | STM32F411; a Linux board for the Linux items |
| 3 | Caches and multicore | Which assumptions break on a bigger chip? | [6](understand-deeper-from-config-to-optimization.md#goal-6-move-to-cached-and-multicore-chips) | Cortex-M7 board, PC or multicore Linux board |
| 4 | AI on a microcontroller | Does the model fit, and does it still fit with the rest of the system? | — | STM32F411 or larger MCU |
| 5 | AI accelerators | Is compute or memory the limit? | — | NPU tools, simulator |
| 6 | Security and safety | How can the AI device be attacked, or fail? | — | Any of the above |
| 7 | Architect | Which trade-off, and why? | — | Paper and prototype |

---

## Lvl 0: Measure before optimizing

**Goal 1: Measure time in CPU cycles.**
- Use the DWT cycle counter, `CYCCNT`. It counts processor clock cycles and wraps to zero on overflow [2].
- Convert cycles to time. At 100 MHz, 100 cycles = 1 µs.

**Goal 2: Report a distribution, not an average.**
- Record minimum, median, p99, p99.9 and maximum.
- **Jitter** is the variation in timing. **Worst case** is what a hard deadline depends on.
- A measured maximum is not a proven worst case. It is only the worst you have seen ([details](Goal3_Point5_WorstResponseTime.md#measured-is-not-proven)).

**Goal 3: Write a latency budget.**
- Split the path from input to output into stages. Give each stage a time limit.
- The stages and how to measure each one: [the hidden latency problem](Goal2_Point6_LatencySources.md). A worked budget for one IMU sample: [Goal 3](understand-deeper-from-config-to-optimization.md#goal-3-ensure-rtos-determinism).

**Read**
- DWT register description [2]
- [3.4.3 Interrupt Latency](../embedded-basic/md/3.4.3-Embedded-Fundamentals-InterruptLatency.md)
- [1.08 Timebase](<../stm-tutorials/1.08 stm_f4111_timebase_system.md>)

**Do**
- Measure the entry time of one interrupt 10,000 times. Repeat with UART and DMA traffic running.

**Done when** you can show a histogram and explain what causes its slowest samples.

---

## Lvl 1: Data movement — DMA, SPI and the bus

This level covers Goals 1 and 2. Work through both on the STM32F411 project.

**Goal 1: Understand the system mechanism.** *How does data move, and why this way?*
- Trace one sample: sensor → SPI shift register → data register → DMA → bus matrix → SRAM → interrupt → application. For each step, state who starts it, how long it takes, and what happens if it is late.
- Calculate before measuring. SPI wire time = bits ÷ clock. The 15-byte IMU read is 120 bits, so at 1 MHz it takes 120 µs. Add chip-select delay, DMA start-up, interrupt entry and processing. Compare with the measurement. The gap is what you do not understand yet.
- DMA is not free. The STM32F411 bus matrix has six masters: three CPU buses and three DMA buses [33, §2.1]. During a DMA burst, the AHB transfers are locked and the arbiter does not take the bus away from the DMA [3, 33]. Longer bursts can therefore make another master wait.
- Choose polling, interrupt or DMA for each transfer. For one or two bytes, setting up DMA can cost more than it saves.
- Before you move DMA code to another chip, ask the four questions in Goal 1.
- Details: [Goal 1](understand-deeper-from-config-to-optimization.md#goal-1-understand-the-system-mechanism).

**Goal 2: Configure for correct data flow.** *Does every sample arrive, complete and in order?*
- State "no data loss" with its limits: a sample rate, and the longest time the consumer may stall.
- Choose clocks from the slowest device limit, not the maximum ([details](Goal2_Point1_PrescalerResolution.md)).
- Let only one side use a buffer at a time, so the CPU never reads a torn sample ([details](Goal2_Point2_TornSample.md)).
- Know whether a cache sits between the CPU and the DMA buffers ([details](Goal2_Point3_CacheUsage.md)). Lvl 3 covers chips where one does.
- A buffer absorbs a short burst. It cannot fix a consumer that is too slow on average ([details](Goal2_Point4_ClockSpeedMismatch.md)).
- Put a counter at every place a sample can be lost. A loss without a counter is silent ([details](Goal2_Point5_SampleLoss.md)).
- Details: [Goal 2](understand-deeper-from-config-to-optimization.md#goal-2-configure-for-correct-data-flow), with a sized queue for the IMU in its sample solution.

**Read**
- ST AN4031, DMA on STM32F2/F4/F7 [4]
- RM0383 §2.1 bus matrix and §9.3 DMA [33]
- [1.18 IMU SPI DMA](<../stm-tutorials/1.18 stm_f411_imu_spi_dma.md>)
- [1.16.3 Logger ring buffer](<../stm-tutorials/1.16.3 stm_f411_uart_logger_ring.md>)
- [1.17 Data path architecture](<../stm-tutorials/1.17 stm_f411_data_path_architecture.md>)

**Do**
- Read the IMU three ways: polling, interrupt and DMA. Compare CPU load, latency and jitter.
- Run a memory-to-memory DMA at the same time. Measure how much the control loop slows down.
- Add the loss counters of Goal 2 to the project. Run it for one hour.

**Done when** you can predict the transfer time, explain the error, say when DMA is **not** worth using, and name the load at which samples start to be lost.

---

## Lvl 2: Timing under load — RTOS, budget and overload

This level covers Goals 3, 4 and 5. The deep dive works through them on the STM32F411 project, with FreeRTOS as an extension. Each goal ends with what changes on Linux or in larger systems.

**Goal 3: Ensure RTOS determinism.** *Does the system react before the deadline, every time?*
- **Deterministic** means the response always finishes within a known limit. It does not mean fast.
- Set interrupt priorities from deadlines ([details](Goal3_Point1_PriorityAssignment.md)). Know which interrupts may call the RTOS ([details](Goal3_Point2_SyscallPriority.md)).
- Create tasks, stacks and queues at start-up, not in the periodic path ([details](Goal3_Point3_RuntimeAllocation.md)).
- Protect shared data: one writer per variable, atomic access, or a short critical section ([details](Goal3_Point4_SharedData.md)).
- Calculate the worst response time. Use measurement to check the model, not to replace it ([details](Goal3_Point5_WorstResponseTime.md)).
- **On Linux:** PREEMPT_RT replaces spinning locks with sleeping locks that support priority inheritance. It also runs most interrupt handling in threads [10]. This reduces the code that cannot be preempted [10]. It does not make every driver or application real-time.
- Details: [Goal 3](understand-deeper-from-config-to-optimization.md#goal-3-ensure-rtos-determinism).

**Goal 4: Balance determinism and low latency.** *Which limit matters most, and who gets the budget?*
- Determinism, low latency and throughput are different targets. Larger batches mean fewer interrupts, but older data.
- Give every component a budget, with a calculated value, a measured value and an owner ([details](Goal4_Point1_ResourceBudget.md)).
- Find the dominant constraint before you optimize. Improving anything else changes little ([details](Goal4_Point2_DominantConstraint.md)).
- Fault detection plus reaction must fit inside the fault-tolerant time interval ([details](Goal4_Point3_FaultReactionTime.md)).
- **Choose the platform:** bare metal, RTOS or Linux. Compare deadlines, throughput, isolation, drivers, update needs and certification effort.
- **Interrupts or polling:** interrupts save CPU time when events are rare. Polling can reduce latency when they are frequent. Linux busy polling makes this trade directly: more CPU cycles for lower latency [11].
- Details: [Goal 4](understand-deeper-from-config-to-optimization.md#goal-4-balance-determinism-and-low-latency).

**Goal 5: Stay correct under overload and faults.** *What happens when the budget is broken?*
- Calculate how fast a queue fills when the consumer is too slow. A larger queue only delays the failure and makes the data older ([details](Goal5_Point1_QueueGrowth.md)).
- Decide what happens when a buffer is full: drop oldest, drop newest and count it, or never drop and hold the producer back. Count every drop ([details](Goal5_Point2_DropPolicy.md)).
- Plan recovery: detect, react with the cheapest step first, and trust the channel again only after several good samples ([details](Goal5_Point3_FaultRecovery.md)).
- **Tail latency in larger systems:** queueing is one of the causes of latency variation, and several layers of queues amplify it. Rare slow episodes that do not matter in a moderate-size system can come to dominate at large scale [13]. That paper is about data centers. The queueing lesson still applies to buses, mailboxes and task queues.
- Details: [Goal 5](understand-deeper-from-config-to-optimization.md#goal-5-stay-correct-under-overload-and-faults).

**Read**
- *From Configuration to Optimization*, Goals 3–5 and their problem files
- [1.19.4 Preemption](<../stm-tutorials/1.19.4 stm_f411_sonar_tim2_capture_preempt.md>) and [1.23 Watchdog](<../stm-tutorials/1.23 stm_f411_watchdog.md>)
- PREEMPT_RT theory of operation [10], NAPI [11]
- Dean and Barroso, *The Tail at Scale* [13]

**Do**
- Calculate the worst response time of each task in the [Goal 4 sample](understand-deeper-from-config-to-optimization.md#sample-solution-three-sensors-on-stm32f411). Then measure it. The measurement must stay below the calculation.
- Attack the project on purpose: run the [Goal 5 tests](understand-deeper-from-config-to-optimization.md#sample-solution-attack-the-project-on-purpose), and predict each result first.
- On a Linux board: measure a periodic task when idle, then under CPU, memory and I/O load. Repeat with PREEMPT_RT.

**Done when** you can present a worst-case argument, list its assumptions, and predict what each overload test will show.

---

## Lvl 3: Caches and multicore

This level covers Goal 6. The STM32F411 cannot show these problems. It has one Cortex-M4 CPU [35]. Its ART accelerator caches reads from flash [33, §3.4.2]. AN4031 covers the F2, F4 and F7, and gives DMA cache-maintenance rules only for the STM32F7 [4, §4.10]. This level needs other hardware.

**Goal 6: Move to cached and multicore chips.** *Which assumptions break on a bigger chip?*

*Caches*
- Access order and data layout affect speed, not only the number of instructions.
- Learn: cache line, hit, miss, locality, tightly coupled memory (TCM).

*DMA and the data cache*
- CPU writes, DMA reads: clean the cache before the DMA starts [4, 5, 34].
- DMA writes, CPU reads: invalidate the cache after the DMA completes, before the CPU reads [4, 5].
- ST prefers non-cacheable memory for DMA buffers, set up with the MPU [4]. AN4839 also lists write-through and shared regions as options [34].
- Align DMA buffers to cache lines, which are 32 bytes on Cortex-M7 [5]. Without this, a CPU write and a device write in the same line can corrupt each other [6].

*Ordering*
- Learn what `volatile` does **not** do: it does not make access atomic, and it does not order other memory accesses for another core. The single-core case: [the shared data problem](Goal3_Point4_SharedData.md).
- Learn the Arm barriers DMB, DSB and ISB [7].
- Learn C++ `acquire`, `release` and `seq_cst`.

*Sharing between cores*
- Disabling interrupts stops only the current core.
- Build a single-producer single-consumer (SPSC) ring buffer. The single-core version is the queue in the [Goal 2 sample solution](understand-deeper-from-config-to-optimization.md#sample-solution-size-the-buffer-for-mpu-6500-on-stm32f411).
- Avoid **false sharing**: unrelated data in one cache line that several cores use. The kernel documentation reports that cases where it hurts performance are seen more often as core counts rise [8].
- Timing analysis changes too. On one core, timing is usually verified in two steps: find each task's worst-case execution time in isolation, then check the schedule. On multicore, tasks on other cores share buses, caches and memory, and isolated times can give response times that are optimistic by a large margin [12].
- Details: [Goal 6](understand-deeper-from-config-to-optimization.md#goal-6-move-to-cached-and-multicore-chips).

**Read**
- Drepper, *What Every Programmer Should Know About Memory* [9]
- ST AN4839, level 1 cache on STM32F7 and STM32H7 [34]
- Linux DMA API guide [6] and false sharing guide [8]
- Arm AN321, memory barriers [7]
- Survey of multicore timing verification [12]

**Do**
- Cortex-M7: create a DMA cache bug on purpose, then fix it two ways, with cache maintenance and with a non-cacheable MPU region.
- PC or Linux board: run an SPSC queue with its two indexes in the same cache line, then in separate lines. Compare.

**Done when** you can explain why a program that works on Cortex-M4 can fail on Cortex-M7 or multicore.

---

## Lvl 4: AI on a microcontroller

The model is one more part of the system from Lvl 0–3. It must fit their budgets, not only run.

**Goal 1: Understand the inference pipeline.**
- Path: sensor → pre-processing → inference → post-processing → action. The sensor step is the data path of Lvl 1.
- Budget the **whole** path. MLPerf Tiny measures inference only, without pre- and post-processing [14].

**Goal 2: Understand quantization.**
- Storing a value in 8 bits instead of 32 cuts weight storage by about 4 times.
- One well-known method uses 8-bit weights and activations with 32-bit biases, so inference needs only integer arithmetic [15].
- Accuracy can drop. Always test on your own data.

**Goal 3: Plan memory.**
- Flash holds weights and code. SRAM holds activations, buffers and stacks.
- TensorFlow Lite Micro uses one fixed-size **arena** supplied by the application. It allocates only during initialization, not during inference [16]. This is the start-up allocation rule of Lvl 2 ([details](Goal3_Point3_RuntimeAllocation.md)).
- **Peak** SRAM matters, not the average. In many CNNs, the first few blocks need far more memory than the rest [17].

**Goal 4: Use optimized kernels.**
- CMSIS-NN reported 4.6 times better runtime and 4.9 times better energy efficiency than its baseline, for one CIFAR-10 network on Cortex-M [18].

**Goal 5: Fit inference into the system budget.**
- Inference is one more task. Its worst execution time is one more term in the response-time calculation of Lvl 2 ([details](Goal3_Point5_WorstResponseTime.md)).
- Add its CPU load, arena, flash and bus use to the resource budget ([details](Goal4_Point1_ResourceBudget.md)). At a high inference rate, it can become the dominant constraint ([details](Goal4_Point2_DominantConstraint.md)).
- Run it in a task, not in an interrupt handler, so the sensor handlers keep their deadlines ([details](Goal3_Point1_PriorityAssignment.md)).
- Decide what happens when inference falls behind the sensor: which input windows to drop, and how to count them ([details](Goal5_Point2_DropPolicy.md)).

**Read**
- TensorFlow Lite Micro [16], CMSIS-NN [18], MCUNetV2 [17], MLPerf Tiny [14], quantization [15]

**Do**
- Run a small motion classifier on IMU data, on the F411.
- Compare float and int8, and reference and CMSIS-NN kernels.
- Record latency distribution, arena size, flash size and accuracy.
- Add the inference task to the Lvl 2 schedule. Recalculate the response times of the other tasks.

**Done when** you can say whether a model fits **before** you flash it, confirm it by measurement, and show that the other tasks still meet their deadlines.

---

## Lvl 5: AI accelerators and the memory limit

**Goal 1: Find out whether compute or memory is the limit.**
- The **Roofline** model: attainable performance = min(peak compute, memory bandwidth × operational intensity) [19].
- Operational intensity is the number of operations done per byte moved from memory.
- More compute units do not help a memory-limited model.
- This is the dominant-constraint question of Lvl 2, applied to a model ([details](Goal4_Point2_DominantConstraint.md)).

**Goal 2: Understand why data movement matters.**
- Published 45 nm figures: about 0.62 pJ for a 16-bit integer multiply and about 640 pJ for a DRAM access [20]. The exact ratio depends on the technology and data size.
- Accelerators therefore use local memory, data reuse and special **dataflows** [21].

**Goal 3: Understand NPU design choices.**
- Learn: MAC array, systolic array, scratchpad, tiling, operator fallback to the CPU.
- Google's first TPU used simple, deterministic execution and a software-managed on-chip memory. Its authors say this suited 99th-percentile latency better than CPU and GPU features that mostly improve average speed. Four of its six workloads were still memory-bound [22].

**Goal 4: Evaluate the full system, not peak TOPS.**
- Studying an accelerator alone hides contention, operating system and software costs [23].
- Ask the vendor: which operators are supported, where the tensors live, what the latency is with other bus traffic, and how good the compiler is. Then treat it like the DMA contention of Lvl 1: find out which memories and buses the NPU shares with the CPU and DMA, and measure with that traffic running.

**Goal 5: Understand language models on edge devices.**
- Simple upper bound for one user: tokens per second ≤ memory bandwidth ÷ bytes read per token.
- If about 1 GB of weights is read per token at 8 GB/s, the limit is about 8 tokens per second, whatever the TOPS figure.
- The key-value (KV) cache also needs memory, and it grows with context length [24].

**Read**
- Roofline [19], Sze et al. survey [21], TPU paper [22], Gemmini [23], KV cache survey [24]
- Arm Vela compiler options for Ethos-U [25]. Check the supported memory modes for your exact NPU and tool version, because secondary documents disagree.

**Do**
- Draw a Roofline for one device. Place two models on it.
- Compile one model with Vela for two NPU sizes. Compare SRAM use and estimated cycles, and list operators that fall back to the CPU.

**Done when** you can explain why a chip with higher TOPS may run your model slower.

---

## Lvl 6: Security and safety of AI devices

**Goal 1: Build on a trusted platform.**
- Learn: root of trust, secure boot, secure update, attestation, isolation, secure storage.
- These are core parts of the PSA Platform Security Model [26].
- Trusted Firmware-M is an open implementation for Cortex-M. Its default secure bootloader is based on MCUboot [27].

**Goal 2: Treat the model as an asset.**
- Protect its **integrity**: sign it and check it like firmware.
- Protect its **confidentiality**: encrypt it when stored outside the chip, if it is valuable.
- Side channels are a real risk. Researchers recovered neural network architecture details from an Arm Cortex-M3 by measuring timing and electromagnetic emanations. Their attacker was non-invasive and passive [28].

**Goal 3: Learn attacks on the AI itself.**
- NIST groups attacks on predictive AI into **evasion**, **poisoning** and **privacy** attacks [29].
- Secure boot does not stop evasion. The model is genuine, but the input is malicious.
- NIST says there is no foolproof defense yet [30]. Add plausibility checks and a safe fallback outside the model, as in [the fault recovery problem](Goal5_Point3_FaultRecovery.md).

**Goal 4: Connect security to timing.**
- Signature checks add boot time. Encryption adds memory latency. Isolation adds switching cost.
- Put these in the latency budget from Lvl 0 and the resource budget from Lvl 2 ([details](Goal4_Point1_ResourceBudget.md)).

**Goal 5: Learn automotive AI safety.**
- ISO/PAS 8800:2024 covers safety-related AI systems in series-production road vehicles. It addresses output insufficiencies, systematic errors and random hardware errors of AI elements [31].
- A safety mechanism around the model must also be fast enough: detection plus reaction inside the fault-tolerant time interval ([details](Goal4_Point3_FaultReactionTime.md)).

**Read**
- PSA security model [26], NIST AI 100-2 [29], CSI NN [28], ISO/PAS 8800 [31]
- [3.3.5 Secure Boot](../embedded-basic/md/3.3.5-Embedded-Fundamentals-SecureBoot.md)
- [1.14 Bootloader](<../stm-tutorials/1.14 stm_f411_bootloader.md>) and [1.15 Boot protection](<../stm-tutorials/1.15 stm_f411_boot_protection.md>)

**Do**
- Extend your bootloader check to a separate model image, with a version number and rollback protection.
- Write a one-page threat model: assets, attackers, entry points, mitigations, remaining risk.

**Done when** you can say which attacks your design stops, and which it does not.

---

## Lvl 7: Think and work as an architect

This level brings Lvl 0–6 together in one product that uses AI.

**Goal 1: Turn wishes into measurable requirements.**
- Weak: "The system must be fast."
- Strong: "With CAN load at 80%, p99.9 from sensor sample to output is below 5 ms, over one hour."

**Goal 2: Make trade-offs visible.**
- The Architecture Tradeoff Analysis Method (ATAM) uses scenarios to judge a design against several quality attributes at once. It identifies risks, sensitivity points and trade-off points [32].

| Decision | You gain | You may lose |
| --- | --- | --- |
| Larger DMA batch | Fewer interrupts, higher throughput | Older data, higher latency |
| int8 instead of float | Memory, speed | Some accuracy |
| Weights in external memory | Larger model | Latency, energy, exposure to probing |
| Polling a core | Lower latency | CPU time, power |
| Stronger isolation | Fault and attack containment | Switching time, memory |

**Goal 3: Record decisions.**
- Write a short record for each: context, options, decision, consequences, and the measurement behind it.

**Goal 4: Design for the product's life.**
- Consider cost, supply, power, heat, testing, field updates, diagnostics and team skills.

**Capstone: predictive vibration monitor**
- IMU → DMA → feature extraction → int8 model → CAN or UART alert.
- Deliver: requirements, block diagram, latency budget, memory map, threat model, decision records and a measured report under overload, using the [Goal 5 tests](understand-deeper-from-config-to-optimization.md#sample-solution-attack-the-project-on-purpose) as a starting point.

**Done when** another engineer can challenge any decision and you can answer with data.

---

## AI on chip: summary of the four aspects

| Aspect | Key questions | Measure | Level |
| --- | --- | --- | --- |
| **Latency** | What is the worst delay from sensor to action? | p50, p99, p99.9, maximum | 0, 2, 4 |
| **Performance** | Is compute or memory the limit? How much is falling back to the CPU? | Inferences/s, utilization, energy per inference | 4, 5 |
| **Memory** | What is the peak SRAM? Where are the weights? | Arena peak, flash size, bandwidth | 3, 4, 5 |
| **Security** | Can the model be stolen, replaced or fooled? | Threats covered, cost of protection | 6 |

They affect each other. Changing one means checking the other three.

## Where to start

1. Do Lvl 0 on the existing IMU project. It needs no new hardware.
2. Do Lvl 1 on the same project. Keep the measurements as a baseline.
3. Do Lvl 2 on the same project. Lvl 4 adds the model to its budget.
4. Do Lvl 4 next if AI is the priority. Do Lvl 3 before Lvl 5.

## References

All links were opened on 2026-12-23, and each claim above was compared with the text of its source, with these limits:

- [3], [25] and [31] refused automated access. The claim cited to [3] was confirmed in [33]. [31] was checked through the ISO store text quoted in a search result, and [25] through search results.
- [13]: only the abstract could be read. The point about queueing comes from a search summary of the full article.
- [9] is a reading recommendation. Only its title, author and date were checked.

Read the original before relying on a detail.

1. M. Fowler, *Mechanical Sympathy*. [Link](https://martinfowler.com/bliki/MechanicalSympathy.html). See also *Principles of Mechanical Sympathy*. [Link](https://martinfowler.com/articles/mechanical-sympathy-principles.html)
2. Texas Instruments, *SWCU194*, DWT registers. This is a different Cortex-M device, so check the STM32F411 and Cortex-M4 manuals too. [Link](https://ti.com/document-viewer/lit/html/SWCU194/GUID-20221117-SS0T-1FBX-B2T9-6KZDFCZJ6FBT)
3. STMicroelectronics, *STM32F413 reference manual*, DMA burst section, on a third-party site. Confirmed for the F411 in [33], §9.3.11. [Link](https://www.manualslib.com/manual/1314834/St-Stm32f413.html?page=223)
4. STMicroelectronics, *AN4031: Using the STM32F2, STM32F4 and STM32F7 Series DMA controller*, DocID022648 Rev 3. §4.10 covers DMA and cache maintenance on the STM32F7. [PDF, English](https://www.st.com/resource/en/application_note/an4031-using-the-stm32f2-stm32f4-and-stm32f7-series-dma-controller-stmicroelectronics.pdf). [PDF, Japanese edition](https://www.st.com/resource/ja/application_note/dm00046011-using-the-stm32f2-stm32f4-and-stm32f7-series-dma-controller-stmicroelectronics.pdf)
5. *Cache Coherency & DMA on Cortex-M7*, a third-party guide. [Link](https://applied-ee.github.io/embedded/docs/digital-interfaces/dma/dma-cache-coherency/). ST's own documents are [4] and [34].
6. Linux kernel, *Dynamic DMA mapping Guide*. [Link](https://docs.kernel.org/core-api/dma-api-howto.html)
7. Arm, *AN321: Cortex-M Programming Guide to Memory Barrier Instructions*, DAI 0321A. [PDF](https://documentation-service.arm.com/static/5efefb97dbdee951c1cd5aaf)
8. Linux kernel, *False Sharing*. [Link](https://docs.kernel.org/kernel-hacking/false-sharing.html)
9. U. Drepper, *What Every Programmer Should Know About Memory*, 2007. [LWN edition](https://lwn.net/Articles/250967/)
10. Linux kernel, *Real-time: Theory of operation*. [Link](https://docs.kernel.org/core-api/real-time/theory.html)
11. Linux kernel, *NAPI*. [Link](https://docs.kernel.org/networking/napi.html)
12. C. Maiza et al., *A Survey of Timing Verification Techniques for Multi-Core Real-Time Systems*, ACM Computing Surveys, 2019. [PDF](https://www-users.york.ac.uk/~rd17/papers/ACMCSUR2019SurveyTimingVerification.pdf)
13. J. Dean, L. A. Barroso, *The Tail at Scale*, CACM, 2013. [Link](https://research.google/pubs/pub40801/)
14. C. Banbury et al., *MLPerf Tiny Benchmark*, 2021. [arXiv](https://arxiv.org/abs/2106.07597)
15. B. Jacob et al., *Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference*, CVPR 2018. [arXiv](https://arxiv.org/pdf/1712.05877)
16. R. David et al., *TensorFlow Lite Micro: Embedded Machine Learning on TinyML Systems*, 2020. [arXiv](https://arxiv.org/pdf/2010.08678)
17. J. Lin et al., *MCUNetV2: Memory-Efficient Patch-based Inference for Tiny Deep Learning*, NeurIPS 2021. [arXiv](https://arxiv.org/pdf/2110.15352)
18. L. Lai, N. Suda, V. Chandra, *CMSIS-NN: Efficient Neural Network Kernels for Arm Cortex-M CPUs*, 2018. [arXiv](https://arxiv.org/pdf/1801.06601)
19. S. Williams, A. Waterman, D. Patterson, *Roofline*, CACM, 2009. [Tech report PDF](https://www2.eecs.berkeley.edu/Pubs/TechRpts/2008/EECS-2008-134.pdf)
20. A. Pedram et al., *Dark Memory and Accelerator-Rich System Optimization in the Dark Silicon Era*, 2016, Table I. [arXiv](https://arxiv.org/pdf/1602.04183). Related: M. Horowitz, *Computing's Energy Problem*, ISSCC 2014. [PDF](https://pages.cs.wisc.edu/~markhill/restricted/isscc2014_horowitz_power_scaling.pdf)
21. V. Sze et al., *Efficient Processing of Deep Neural Networks: A Tutorial and Survey*, Proc. IEEE, 2017. [arXiv](https://arxiv.org/pdf/1703.09039)
22. N. Jouppi et al., *In-Datacenter Performance Analysis of a Tensor Processing Unit*, ISCA 2017. [arXiv](https://arxiv.org/pdf/1704.04760)
23. H. Genc et al., *Gemmini: Enabling Systematic Deep-Learning Architecture Evaluation via Full-Stack Integration*. [arXiv](https://arxiv.org/pdf/1911.09925)
24. *A Survey on Large Language Model Acceleration based on KV Cache Management*. [arXiv](https://arxiv.org/html/2412.19442v3)
25. Arm, *Vela compiler options*. [Link](https://git.mlplatform.org/ml/ethos-u/ethos-u-vela.git/about/OPTIONS.md)
26. PSA Certified, *Platform Security Model 1.1*. [PDF](https://www.psacertified.org/app/uploads/2023/11/JSADEN014_PSA_Certified_SM_V1.1_REL0.pdf)
27. Zephyr Project, *Trusted Firmware-M Overview*. [Link](https://docs.zephyrproject.org/latest/services/tfm/overview.html)
28. L. Batina et al., *CSI NN: Reverse Engineering of Neural Network Architectures Through Electromagnetic Side Channel*, USENIX Security 2019. [Link](https://www.usenix.org/conference/usenixsecurity19/presentation/batina)
29. NIST, *AI 100-2 E2025: Adversarial Machine Learning, A Taxonomy and Terminology of Attacks and Mitigations*, 2025. [Link](https://csrc.nist.gov/pubs/ai/100/2/e2025/final)
30. NIST, summary of the adversarial machine learning report. [Link](https://www.nist.gov/node/1834281)
31. ISO, *ISO/PAS 8800:2024 Road vehicles — Safety and artificial intelligence*. [Link](https://www.iso.org/standard/83303.html)
32. SEI, *The Architecture Tradeoff Analysis Method*. [Link](https://www.sei.cmu.edu/library/the-architecture-tradeoff-analysis-method-2)
33. STMicroelectronics, *RM0383, STM32F411xC/E reference manual, Rev 4*. §2.1 bus matrix; §3.4.2 ART accelerator; §9.3.11 single and burst transfers. [PDF](https://www.st.com/resource/en/reference_manual/rm0383-stm32f411xce-advanced-armbased-32bit-mcus-stmicroelectronics.pdf)
34. STMicroelectronics, *AN4839: Level 1 cache on STM32F7 Series and STM32H7 Series*, Rev 2, §3.2. [PDF](https://www.st.com/resource/en/application_note/an4839-level-1-cache-on-stm32f7-series-and-stm32h7-series-stmicroelectronics.pdf)
35. STMicroelectronics, *DS10314, STM32F411xC/E datasheet, Rev 8*. [PDF](https://www.st.com/resource/en/datasheet/stm32f411ce.pdf)

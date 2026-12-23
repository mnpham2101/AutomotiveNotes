# From Configuration to Optimization

## Purpose

Configuring a peripheral is the first step. The next step is to explain how the whole system behaves when parts share resources, run late or fail.

| | Component level | System level |
| --- | --- | --- |
| Statement | "I can configure SPI with DMA." | "I know the highest data rate, the worst response time, and what happens when the system is overloaded." |
| Evidence | It works on the bench | Calculation, measurement and a failure test |

Each goal has a **Basic** level, an **Advanced** level and a **Sample solution**. Each goal also fixes a weakness left by the goal before it.

This document is the worked example for Lvl 1–3 of the [study roadmap](overview.md). The roadmap adds readings, exercises, and the levels that bring AI onto the chip.

| Goal | Question it answers | What it adds to the previous goal |
| --- | --- | --- |
| [1. Understand the mechanism](#goal-1-understand-the-system-mechanism) | How does data move, and why this way? | Starting point |
| [2. Configure for no data loss](#goal-2-configure-for-correct-data-flow) | Does every sample arrive, complete and in order? | Knowing the path → making it reliable |
| [3. Ensure RTOS determinism](#goal-3-ensure-rtos-determinism) | Does the system react before the deadline, every time? | Data arrives → data is used **on time** |
| [4. Balance determinism and low latency](#goal-4-balance-determinism-and-low-latency) | Which limit matters most, and who gets the budget? | One sensor on time → **all** sensors sharing one chip |
| [5. Stay correct under overload](#goal-5-stay-correct-under-overload-and-faults) | What happens when the budget is broken? | Normal load → abnormal load |
| [6. Move to cached and multicore chips](#goal-6-move-to-cached-and-multicore-chips) | Which assumptions break on a bigger chip? | STM32F411 → Cortex-M7 and multicore |

**About the samples**

- They use the multi-sensor project from [1.13](<../stm-tutorials/1.13 stm_f411_multisensor_ecu_overview.md>): STM32F411 at 16 MHz, MPU-6500, HC-SR04 and HMC5883L.
- That project is **bare metal**: interrupts plus a main loop. The FreeRTOS parts below are an extension of it.
- Values marked *(illustrative)* are examples, not measurements. Replace them with your own.
- `[n]` points to [References](#references).

---

## Goal 1: Understand the system mechanism

### Basic

- Configure the SPI, the DMA stream and the interrupt.
- Know the data path:

```
sensor → SPI shift register → SPI_DR → DMA → bus matrix → SRAM → interrupt → application
```

### Advanced

**Explain what each part does**

- **SPI** moves bits. The master produces the clock, so it must transmit in order to receive.
- **DMA** moves bytes between `SPI_DR` and SRAM. It starts when SPI raises a request (`RXNE` or `TXE`).
- **The bus matrix** decides who gets access. The STM32F411 has six bus masters, and three of them belong to DMA. The arbitration is round-robin [1].
- **The interrupt** tells the CPU that the transfer is finished.

DMA is not free. It uses the bus, and the CPU still has to start and finish each transfer.

**Explain the purpose: polling, interrupt or DMA**

At 1 MHz, one SPI byte takes 8 µs. That is 128 CPU cycles at 16 MHz. A 15-byte IMU read takes 120 µs.

| Method | CPU work for one 15-byte read | Good when | Bad when |
| --- | --- | --- | --- |
| Polling | Waits for the full 120 µs | Start-up code, very short transfers | The CPU has other urgent work |
| Interrupt per byte | 15 interrupts, one every 8 µs | Slow links, such as a UART command | Bytes arrive quickly |
| DMA | One short start, one short finish | Blocks of data, repeated often | Transfers of 1–2 bytes, where set-up costs more than it saves |

Polling is not always wrong. It has little notification overhead and is easy to analyse. Its problem is that the CPU does nothing useful while it waits.

**Explain the differences between chips**

DMA code does not move from one chip to another without checks.

| Chip | How a request reaches DMA | What to watch |
| --- | --- | --- |
| STM32F411 (Cortex-M4) | Fixed table: each request exists only on certain streams | SPI1 is only on DMA2. Only DMA2 can do memory-to-memory [1] |
| STM32G4 (Cortex-M4) | DMAMUX: a router connects requests to channels [2] | More freedom, but one more block to configure |
| STM32H7 (Cortex-M7) | DMAMUX, with several DMA controllers | DMA cannot reach DTCM memory, and the D-cache can hold old data [3] |
| NXP S32K3 (Cortex-M7) | DMAMUX and eDMA. Each channel is described by a TCD (transfer control descriptor) [4] | Different programming model. The core has instruction and data caches [5] |

For any new chip, ask four questions:

1. Which DMA controller can serve this peripheral?
2. Which memories can that controller reach?
3. Is there a data cache between the CPU and that memory?
4. Who else uses the same bus?

### Sample solution: MPU-6500 on STM32F411

```
INT pin → EXTI1 → start DMA burst → 15 bytes, 120 µs → DMA complete interrupt → sample ready
```

- **Two streams are needed.** DMA2 Stream 3 sends the address and dummy bytes. DMA2 Stream 0 receives the data.
- **The receive stream ends the transfer.** It finishes last, so only it raises the interrupt.
- **Normal mode, not circular.** Each read needs its own chip-select low and high.
- **Result:** the CPU is busy for about 4 µs instead of 120 µs (design estimate from 1.18.2).

Full code: [1.18.2 Data-ready interrupt and DMA burst](<../stm-tutorials/1.18.2 stm_f411_imu_spi_dma_burst.md>).

**Done when** you can draw the path from memory, and say who starts each step and who waits.

**What is still missing:** the path works once. Nothing yet proves that it works for every sample.

---

## Goal 2: Configure for correct data flow

"No data loss" is only true within limits. State them: *no loss at 100 samples/s, if the consumer never stalls longer than 10 ms.*

### Basic

- Set peripheral clocks to the default, the maximum, or the value in the requirement.
- Check that data arrives.

### Advanced

**1. Understand proper clock configm — maximum frequency is not always optimum**

- Each device has its own limit. The MPU-6500 allows 1 MHz SPI for register access, and 20 MHz for reading sensor and interrupt registers.
- SPI prescalers are powers of 2, so a faster bus clock can give a slower legal SPI clock.
- With one 1 MHz-safe setting at 100 MHz, the 15-byte read takes about 154 µs instead of 120 µs. A second, faster setting for data reads avoids this.
- Choose clocks from the requirement: slowest device limit first, then the bus clock, then the CPU clock.

Details: [The prescaler resolution problem](Goal2_Point1_PrescalerResolution.md)

**2. Prevent torn samples with ownership flags**

- The hardware allows it, but the CPU can get a **torn sample**: part new, part old.
- Use **ownership**: only one side may use the buffer at a time.
- Continuous streams: hardware double-buffer mode. This SPI sensor: copy to a second buffer.

Details: [The torn sample problem](Goal2_Point2_TornSample.md)

**3. Handle cache coherence between CPU and DMA**

- STM32F411: no data cache for SRAM, so DMA buffers need no cache maintenance.
- Its ART accelerator caches **flash** only and hides wait states.
- Cortex-M7: clean before DMA reads, invalidate before the CPU reads.

Details: [The stale data problem](Goal2_Point3_CacheUsage.md)

**4. Reconcile different clock speeds with handshakes and queues**

- Flags tell when a byte is ready, and the AHB/APB bridge joins the two buses.
- DMA waits for each byte instead of the CPU.
- A queue absorbs a **temporary** rate difference. It cannot fix a permanent one.

Details: [The speed mismatch problem](Goal2_Point4_ClockSpeedMismatch.md)

**5. Detect and prevent silent sample loss**

- Four places: sensor register, `SPI_DR`, transfer start and hand-over to the consumer.
- Put a counter at each one. A loss without a counter is silent.
- Add your own sequence number and timestamp; SPI has neither.

Details: [The silent loss problem](Goal2_Point5_SampleLoss.md)

**6. Identify and measure latency sources**

- Interrupts: entry time, higher-priority handlers and disabled interrupts.
- Transfer: DMA set-up, wire time, bus contention and flash wait states.
- Consumer: blocking calls and task switching, often the largest part.

Details: [The hidden latency problem](Goal2_Point6_LatencySources.md)

### Sample solution: size the buffer for MPU-6500 on STM32F411

**Case A: 100 Hz.** One sample arrives every 10 ms.

- The single slot of [1.17](<../stm-tutorials/1.17 stm_f411_data_path_architecture.md>) is enough if the main loop always returns within 10 ms.
- A 60-character log line sent by polling takes 60 × 87 µs ≈ 5.2 ms. One line is safe. Two lines in a row (10.4 ms) can lose a sample.
- This is one reason why the project logs through DMA.

**Case B: 1 kHz.** One sample arrives every 1 ms.

- SPI is busy for 120 µs of every 1000 µs, so 12%. The bus is still fine.
- A 5.2 ms stall now spans up to 6 samples. A single slot loses most of them.
- Use a queue of 8 samples. With 24 bytes each, the cost is 192 bytes of SRAM.

```c
typedef struct {
    uint32_t seq;        /* data-ready edge number: a gap means a lost sample */
    uint32_t t_us;       /* time of the edge */
    uint8_t  raw[14];
} imu_sample_t;          /* 24 bytes with padding */

#define Q_LEN 8U         /* power of two */
static imu_sample_t      s_q[Q_LEN];
static volatile uint32_t s_head;       /* written by the ISR only */
static volatile uint32_t s_tail;       /* written by the consumer only */
static volatile uint32_t s_dropped;

/* Called from the DMA complete interrupt */
static void q_push(const imu_sample_t *s)
{
    if ((s_head - s_tail) == Q_LEN) {  /* full: count it, never hide it */
        s_dropped++;
        return;
    }
    s_q[s_head % Q_LEN] = *s;
    __DMB();                           /* data first, then the index */
    s_head++;
}

/* Called from the main loop or one task */
static int q_pop(imu_sample_t *out)
{
    if (s_head == s_tail)
        return 0;
    __DMB();                           /* index first, then the data */
    *out = s_q[s_tail % Q_LEN];
    __DMB();                           /* copy done before the slot is freed */
    s_tail++;
    return 1;
}
```

- It is safe without a lock because there is **one producer and one consumer**, and each index has one writer.
- This code is a sketch. It has not been compiled or run on the board.

**Done when** `missed`, `dropped` and `OVR` stay at zero for one hour, and you can calculate the load at which they stop being zero.

**What is still missing:** no sample is lost, but a sample can still wait too long in the queue.

---

## Goal 3: Ensure RTOS determinism

**Deterministic** means the response always finishes within a known limit. It does not mean fast.

### Basic

- Enable an interrupt so the system reacts to a signal.
- Do the work inside the interrupt handler, with the default priority.

This fails when a second interrupt arrives. A long handler delays every handler with the same or lower priority.

### Advanced

**1. Configure interrupts by deadline**

- All interrupts start at priority 0. Ask: *what is lost if this handler waits?* The shortest deadline gets the lowest number.
- Keep handlers short and bounded: move data, signal, return.
- Set the priority **before** enabling the interrupt.
- On Cortex-M, a **lower number is more urgent**. In FreeRTOS, a **higher number is a more urgent task**.

Details: [The priority assignment problem](Goal3_Point1_PriorityAssignment.md)

**2. Know which interrupts may call the RTOS**

- FreeRTOS critical sections mask only up to a limit, through `BASEPRI`.
- An interrupt may call `...FromISR` only if its priority number is **equal to or greater than** the limit [7].
- With a limit of 5, a common value in CubeMX projects, the IMU handler (priority 3) must **not** call FreeRTOS. The limit must never be 0.

Details: [The syscall priority problem](Goal3_Point2_SyscallPriority.md)

**3. Configure buffers and memory**

- Create tasks, stacks and queues at start-up. Do not allocate memory in the periodic path.
- Size stacks from measurement: `uxTaskGetStackHighWaterMark()` and overflow checking.
- Static memory makes memory use predictable, **not** execution time.

Details: [The run-time allocation problem](Goal3_Point3_RuntimeAllocation.md)

**4. Handle concurrency**

- `x++` is load, add, store. An interrupt in between loses an update. `volatile` does not help.
- Prefer one writer per variable; then atomic `LDREX`/`STREX`; then a short critical section.
- Between tasks: mutexes with priority inheritance, fixed lock order, time-outs. Better still, one owner per resource.

Details: [The shared data problem](Goal3_Point4_SharedData.md)

**5. Calculate the worst response time**

- `R = B + C + Σ ceil(R / Tj) × Cj`, repeated until `R` stops changing. Safe if `R` ≤ deadline.
- Interrupts and kernel time count as higher-priority work too.
- A measured maximum is **not** a proven worst case. It is only the worst you have seen.

Details: [The worst response time problem](Goal3_Point5_WorstResponseTime.md)

### Sample solution: MPU-6500 task on STM32F411 with FreeRTOS

```
EXTI1 ISR → DMA burst → DMA complete ISR → notify → IMU task → output
```

```c
/* End of DMA2_Stream0_IRQHandler, after the sample is in the queue */
BaseType_t woken = pdFALSE;
vTaskNotifyGiveFromISR(s_imu_task, &woken);
portYIELD_FROM_ISR(woken);             /* run the IMU task now if it is the most urgent */

/* IMU task */
static void imu_task(void *arg)
{
    imu_sample_t s;
    (void)arg;
    for (;;) {
        if (ulTaskNotifyTake(pdTRUE, pdMS_TO_TICKS(20)) == 0U) {
            imu_set_safe();            /* no sample for two periods */
            continue;
        }
        while (q_pop(&s))
            imu_process(&s);
    }
}
```

`imu_set_safe()` and `imu_process()` are your own functions. This code is also an untested sketch.

**Configuration notes**

- Set `configLIBRARY_MAX_SYSCALL_INTERRUPT_PRIORITY` to 2. The existing priorities 2–6 may then call FreeRTOS.
- Cost: FreeRTOS critical sections now also delay the sonar interrupt (priority 2). This is acceptable while the delay stays far below its 116 µs deadline, because the timer hardware already stored the edge time.
- FreeRTOS uses SysTick. The project's own SysTick time base must be merged with it, or moved to another timer.

**Budget for one IMU sample at 100 Hz**

| Stage | Time | Source |
| --- | --- | --- |
| INT to burst start | 2 µs | Design estimate, 1.18.2 |
| SPI burst | 120 µs | Calculated |
| Complete interrupt and copy | 2 µs | Design estimate, 1.18.2 |
| Task wake-up | 20 µs | *(illustrative)* |
| Tilt calculation and output | 300 µs | *(illustrative)* |
| **Total** | **444 µs** | Deadline: 10 ms |

**Done when** you can show the calculated limit, the measured maximum below it, and the list of assumptions.

**What is still missing:** this budget covers one sensor. The others use the same CPU, bus and memory.

---

## Goal 4: Balance determinism and low latency

These are different targets:

| | Determinism | Low latency | Throughput |
| --- | --- | --- | --- |
| Question | Is it **always** before the deadline? | How **soon** is it done? | How **much** per second? |
| Measure | Worst case, jitter | Median, p99, p99.9 | Samples/s, bytes/s |
| Typical method | Fixed priorities, bounded work | Short path, no waiting | Larger batches |

They can conflict. Larger batches mean fewer interrupts, but older data.

### Basic

- Each component works alone, but there is **no budget** between them.
- Deadlines and functional safety are discussed late, when a test fails.

### Advanced

**1. Give every component a budget**

- Time: CPU load, response time and bus time. Memory: stack, buffers and flash.
- Each line has a budget, a calculated value, a measured value and an owner.
- Keep a reserve for later features. Decide its size at the start.
- Automotive SPICE asks for resource consumption objectives in the architecture (SWE.2.BP5).

Details: [The unbudgeted resource problem](Goal4_Point1_ResourceBudget.md)

**2. Separate a constraint from the dominant constraint**

- A **performance constraint** is any limit the design must respect. The **dominant constraint** is the one you hit first.
- Improving anything else changes little: a 6.25× faster CPU makes one IMU sample only 2.2× faster, because SPI becomes dominant.
- To find it: list resources, calculate each load, pick the highest, predict, change the load, measure.

Details: [The dominant constraint problem](Goal4_Point2_DominantConstraint.md)

**3. Include functional safety in the budget**

- Detection time plus reaction time must fit inside the **fault-tolerant time interval** (FTTI).
- The project's 100 ms watchdog window detects a fault after up to almost 200 ms, not 100 ms.
- With an FTTI of 150 ms this is too slow, even though every task meets its deadline.
- Low-criticality code, such as logging, must not delay or corrupt safety code.

Details: [The fault reaction time problem](Goal4_Point3_FaultReactionTime.md)

### Sample solution: three sensors on STM32F411

**Compare the sensors**

| | MPU-6500 (accelerometer, gyroscope) | HC-SR04 (ping sensor) | HMC5883L (magnetometer) | UART log |
| --- | --- | --- | --- | --- |
| Period | 10 ms | 60 ms | 33 ms | 500 ms per channel, or on change |
| Hard event deadline | 10 ms | **116 µs** between edges at 2 cm | 33 ms | None |
| Data | 14 bytes per sample | 4 bytes per sample | 6 bytes per sample | About 60 bytes per line |
| Data rate | **1400 bytes/s** | 67 bytes/s | 180 bytes/s | Up to 11,520 bytes/s at 115200 baud |
| Interface time | 120 µs per read | 0 (timer hardware) | Under 1 ms per read | 5.2 ms per line |
| Processing | Square root, `atan2`, later a filter | One multiply and one divide | `atan2` | Text formatting |
| Interrupt priority | 3 | **2** | 4 | 6 |

**Which one is the most time critical?** It depends on the meaning:

- **Interrupt handling: HC-SR04.** The next edge can overwrite the captured value after 116 µs.
- **Control: MPU-6500.** It has the shortest period, and old tilt data makes a balancing system unstable.
- So the sonar has the highest *interrupt* priority, and the IMU has the highest *task* priority. This is not a contradiction. The sonar interrupt only saves a number.

**Which one needs the most memory and processing?**

- **MPU-6500** needs the most among the sensors: highest data rate, floating-point maths, and history if you add a filter or a model.
- One second of raw IMU data at 1 kHz is 14,000 bytes, about 11% of the 128 KB SRAM.
- The largest buffer today belongs to no sensor: the log ring uses 2048 bytes ([1.16.3](<../stm-tutorials/1.16.3 stm_f411_uart_logger_ring.md>)).
- The HC-SR04 needs almost nothing, despite having the shortest deadline. **Urgent does not mean heavy.**

**Check the schedule** *(all execution times illustrative)*

| Task, highest priority first | Period | Execution | CPU load |
| --- | --- | --- | --- |
| IMU | 10 ms | 1.0 ms | 10.0% |
| Magnetometer | 33 ms | 0.5 ms | 1.5% |
| Sonar | 60 ms | 0.5 ms | 0.8% |
| Logger | 500 ms | 3.0 ms | 0.6% |
| **Total** | | | **12.9%** |

With 0.1 ms of blocking for every task, and interrupt time ignored:

- IMU: 0.1 + 1.0 = **1.1 ms**, deadline 10 ms.
- Magnetometer: 0.1 + 0.5 + 1.0 = **1.6 ms**, deadline 33 ms.
- Sonar: 0.1 + 0.5 + 1.0 + 0.5 = **2.1 ms**, deadline 60 ms.
- Logger: 0.1 + 3.0 + 1.0 + 0.5 + 0.5 = **5.1 ms**, no hard deadline.

**Decision**

- At 100 Hz, no resource is close to its limit. Bare metal is enough. An RTOS is a choice for structure and growth, not for speed.
- At 1 kHz with the same 1.0 ms of processing, the IMU task alone needs 100% of the CPU. The **CPU** becomes dominant, not the SPI (12%).
- First actions, in order: check that the FPU is really used, measure the calculation, reduce it, then raise the CPU clock and check the SPI prescaler again (Goal 2).

**Done when** you can name the dominant constraint, support it with a number, and say what becomes dominant after you fix it.

**What is still missing:** the budget assumes that load and hardware stay normal.

---

## Goal 5: Stay correct under overload and faults

### Basic

- Test with normal data for a few minutes.
- Reset the board if something goes wrong.

### Advanced

**1. Calculate how the queue grows**

- At 1 kHz, a consumer that needs 0.5 ms per sample uses 50% of the CPU. It can catch up after a stall.
- At 1.2 ms per sample, it handles only 833 samples/s. The queue grows by 167 samples/s and the queue of 8 is full after about 48 ms.
- A larger queue only delays the failure and makes the data older. Near 100% load, catching up after a stall gets very slow.

Details: [The queue growth problem](Goal5_Point1_QueueGrowth.md)

**2. Choose what to drop**

- Drop oldest for control values, drop newest and count for simple hand-overs, never drop for records.
- Drop-oldest from an interrupt must keep one writer per index: let the consumer skip to the newest.
- Tilt recovers after a lost sample. A gyroscope angle keeps the error, unless `dt` comes from time stamps.

Details: [The drop policy problem](Goal5_Point2_DropPolicy.md)

**3. Plan the recovery**

- Detect: sequence gap, timeout, error flag or impossible value.
- React with a ladder, cheapest first: discard, restart, re-initialise, reset the sensor, safe state.
- Return only after a number of good samples in a row, so the channel does not flap.

Details: [The fault recovery problem](Goal5_Point3_FaultRecovery.md)

### Sample solution: attack the project on purpose

| Test | Expected result |
| --- | --- |
| Raise the IMU rate until samples are lost | Loss starts near the calculated limit |
| Add memory-to-memory traffic on DMA2 | Small extra delay; no loss |
| Stretch one handler to 300 µs (`ECU_DEMO_PREEMPT`, 1.19) | Sonar still correct, because TIM2 preempts it |
| Disconnect a sensor | `SILENT` in the log and a safe output within 200 ms |
| Flood the log | Log lines are dropped; sensor data is not |

See [1.19.4 Preemption](<../stm-tutorials/1.19.4 stm_f411_sonar_tim2_capture_preempt.md>) and [1.23 Watchdog](<../stm-tutorials/1.23 stm_f411_watchdog.md>).

**Done when** you can predict each result before running the test.

---

## Goal 6: Move to cached and multicore chips

### Basic

- Copy the working STM32F411 code to a larger chip.

### Advanced

| Assumption on STM32F411 | On Cortex-M7 or multicore |
| --- | --- |
| CPU and DMA see the same SRAM | The CPU may read old data from its cache |
| DMA can reach the SRAM | Some memories are out of reach, such as DTCM on STM32H7 [3] |
| Disabling interrupts protects shared data | It stops only the current core |
| One CPU instruction stream | Two cores can write at the same time |

- **DMA writes, CPU reads:** invalidate the cache lines before the CPU reads.
- **CPU writes, DMA reads:** clean the cache lines before DMA starts.
- Align the buffer to the cache line (32 bytes on Cortex-M7), and make its size a multiple of the line. Alternatively, place it in a non-cacheable MPU region.
- **Between cores:** use atomic operations with acquire and release order. Keep the producer index and the consumer index in separate cache lines, to avoid **false sharing**.
- More cores do not always reduce latency. Communication between them also takes time.

### Sample solution

- Move the IMU driver to an STM32H7 board. Create the stale-data bug on purpose, then fix it in both ways: cache maintenance and a non-cacheable region.
- The STM32F411 cannot show this problem. It has one core and no data cache for SRAM.

**Done when** you can explain why code that is correct on Cortex-M4 can fail on Cortex-M7.

---

## Check yourself: five questions for any peripheral

| Question | DMA example |
| --- | --- |
| **Mechanism:** how does it work? | Request, stream, address, count, completion |
| **Sharing:** what does it share, and with whom? | Bus, SRAM, streams |
| **Timing:** what decides its delay? | Wire time, contention, interrupt priority |
| **Failure:** what if it is late or overloaded? | Overrun, dropped sample, error flag |
| **Consequence:** what does the application notice? | Old tilt value, late output, safe state |

## Where to go next

- [Study roadmap](overview.md): measurement methods, memory, real-time Linux, AI on chip and security.
- Start with Goal 2, Case A. Add the counters to the existing project and measure them.

## References

1. STMicroelectronics, *RM0383, STM32F411xC/E reference manual, Rev 4*. §2.1 bus matrix; §3.4 ART accelerator; §9.3 DMA, including double-buffer mode and memory-to-memory; §20 SPI overrun and prescaler. [PDF](https://www.st.com/resource/en/reference_manual/rm0383-stm32f411xce-advanced-armbased-32bit-mcus-stmicroelectronics.pdf)
2. STMicroelectronics, *AN5224, Introduction to DMAMUX for STM32 MCUs*. [PDF](https://st.com/resource/en/application_note/an5224-introduction-to-dmamux-for-stm32-mcus-stmicroelectronics.pdf)
3. ST Community, *DMA is not working on STM32H7 devices*. [Link](https://community.st.com/t5/stm32-mcus/dma-is-not-working-on-stm32h7-devices/ta-p/49498)
4. NXP Community, *S32K344 bare-metal DMA initialization*. This is a forum thread; confirm in the S32K3 reference manual. [Link](https://community.nxp.com/t5/S32K/S32K344-bare-metal-DMA-initialization/m-p/2069296)
5. NXP, *S32K3xx data sheet*. [PDF](https://www.mouser.com/datasheet/2/302/S32K3xxDS-3073823.pdf)
6. Arm, *Cortex-M4 Technical Reference Manual r0p1*, Interrupt latency. The limit is 29 cycles if a floating-point context is active and lazy stacking is off. [Link](https://support.arm.com/documentation/100166/0001/Programmers-Model/Exceptions/Interrupt-latency)
7. FreeRTOS, *Running the RTOS on an ARM Cortex-M Core*. [Link](https://www.freertos.org/RTOS-Cortex-M3-M4.html)

Reference 1 was checked in the manual itself. References 2–7 were checked through search extracts only. Text without a number is general engineering knowledge, a calculation, or taken from the linked project tutorials.

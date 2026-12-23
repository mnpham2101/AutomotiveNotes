# Which interrupt runs first? The priority assignment problem

## The problem in one sentence

**Every interrupt starts at priority 0, and the hardware knows nothing about deadlines, so if software does not assign priorities from deadlines, a long or unimportant handler can make an urgent one miss its deadline.**

## What the hardware does

The Cortex-M4 NVIC decides the order. These rules come from the programming manual [1].

| Rule | Consequence | Source |
| --- | --- | --- |
| A **lower** priority value is a **higher** priority | Priority 2 beats priority 3 | [1] §2.3.5 |
| All configurable priorities are 0 after reset | Every interrupt is "most urgent" until software changes it | [1] §2.3.5 |
| The STM32F411 implements 4 priority bits | 16 levels, 0 to 15. The NVIC stores them in bits [7:4] of each byte | [1] §4.3.7 |
| An equal priority does **not** preempt | The new interrupt waits as pending until the running one returns | [1] §2.3.5 |
| Equal priority, both pending: lower exception number first | Order by position in the vector table, not by importance | [1] §2.3.5 |
| Only the **group** priority decides preemption | Subpriority only orders pending interrupts | [1] §2.3.6 |
| An interrupt can become pending while disabled | Enabling it later runs it at once | [1] §4.3.10 |

The project sets priority grouping so that all 4 bits are group priority: `NVIC_SetPriorityGrouping(3)` [1, Table 51]. So every distinct level can preempt every lower level ([1.13](<../stm-tutorials/1.13 stm_f411_multisensor_ecu_overview.md>)).

## What goes wrong with the default

Suppose all interrupts stay at 0.

| Time | IMU DMA complete handler | TIM2 (sonar echo) |
| --- | --- | --- |
| t0 | Starts, runs for 300 µs | — |
| t0 + 50 µs | Still running | Echo edge captured in `CCR1`. Interrupt pending |
| t0 + 166 µs | Still running | **Next edge overwrites `CCR1`** (2 cm echo, 116 µs) |
| t0 + 300 µs | Returns | Runs too late. Overcapture |

- Equal priority means TIM2 cannot preempt. It waits for the full 300 µs.
- The project shows this on purpose with `ECU_DEMO_PREEMPT` in [1.19.4](<../stm-tutorials/1.19.4 stm_f411_sonar_tim2_capture_preempt.md>). With TIM2 at priority 2, it preempts the handler and the distance stays correct.

## The method: priority from deadline

1. For each source, ask: **what is lost if this handler waits, and after how long?** That time is its deadline.
2. Sort by deadline. The shortest deadline gets the lowest number. This is **deadline-monotonic** assignment. For fixed priorities and deadlines no longer than the period, it is optimal: if any fixed order meets all deadlines, this one does [2].
3. Check each handler: the time of all higher-priority handlers, plus the longest blocking, must stay below its deadline. Blocking is a running handler of the same priority, or a section with interrupts disabled.
4. Leave some levels free for later.

The project's result ([1.17](<../stm-tutorials/1.17 stm_f411_data_path_architecture.md>)):

| Priority | Source | What is lost if it waits | Deadline |
| --- | --- | --- | --- |
| 2 | TIM2 capture (HC-SR04) | Next edge overwrites `CCR1` | **116 µs** |
| 3 | EXTI1 + DMA2 Stream 0 (MPU-6500) | Next sample replaces the data registers | 10 ms |
| 4 | EXTI9_5, I2C3, DMA1 Stream 2 (HMC5883L) | Nothing quickly; I2C stretches the clock | 33 ms |
| 5 | TIM3 (software watchdog) | Accuracy of the 100 ms window | 100 ms |
| 6 | UART DMA, button | Throughput of text | None |
| 15 | SysTick | A late tick is caught up | 1 ms |

Levels 0 and 1 are kept free.

**Urgent is not the same as important.** The sonar interrupt has the highest priority, but it only saves one number. Importance belongs to the task level (see [Goal 4](understand-deeper-from-config-to-optimization.md#goal-4-balance-determinism-and-low-latency)).

## Keep handlers short and bounded

A handler's run time becomes delay for others:

- **Blocking** for every handler at the same priority.
- **Interference** for every handler and task at a lower priority.

So a handler should only move data, clear the flag, signal and return. In the project every handler is under about 10 µs at 16 MHz. The shortest deadline, 116 µs, is more than ten times longer ([1.17](<../stm-tutorials/1.17 stm_f411_data_path_architecture.md>)).

Things that do not belong in a handler:

| Avoid | Why |
| --- | --- |
| Waiting for a hardware flag in a loop | The time depends on the hardware, not on the code |
| `printf` or text formatting | Long and variable; the project's 60-character log line takes 5.2 ms by polling |
| Floating-point maths | The stack frame grows by the FPU registers S0–S15 and FPSCR [1, §2.3.7, Figure 12] |

## Configure in the right order

```c
NVIC_SetPriorityGrouping(3);        /* once, before any interrupt: 4 bits of group priority */

NVIC_SetPriority(TIM2_IRQn, 2);     /* 1. priority first */
NVIC_EnableIRQ(TIM2_IRQn);          /* 2. then enable */
```

- If the order is reversed, the interrupt runs at level 0 for a moment, above everything else.
- With FreeRTOS, level 0 is also never allowed for an interrupt that calls the kernel. See [the syscall priority problem](Goal3_Point2_SyscallPriority.md).

## Two scales that run in opposite directions

| | Urgent | Not urgent | Source |
| --- | --- | --- | --- |
| Cortex-M interrupt | 0 | 15 on STM32F411 | [1] §2.3.5 |
| FreeRTOS task | `configMAX_PRIORITIES − 1` | 0 (idle task) | [3] §4.5 |

- The two scales are not related. Any interrupt can preempt any task. A task can never preempt an interrupt [3, §7.8].
- Write the direction next to every priority table, so nobody has to guess.

## How to check it

| Check | How |
| --- | --- |
| Preemption really happens | Read `NVIC_IABR` in the urgent handler: an active lower line means it was preempted ([1.19.4](<../stm-tutorials/1.19.4 stm_f411_sonar_tim2_capture_preempt.md>)) |
| Handler length | Toggle a GPIO at entry and exit and watch it on a logic analyser |
| Deadline is met | Stretch a lower handler on purpose, as `ECU_DEMO_PREEMPT` does, and look for lost data |

## References

1. STMicroelectronics, *PM0214 STM32 Cortex-M4 MCUs and MPUs programming manual, Rev 10*. §2.3.5 exception priorities; §2.3.6 priority grouping and Table 51; §2.3.7 exception entry, Figure 12; §4.3.7 `NVIC_IPRx`; §4.3.10 NVIC hints. [PDF](https://www.st.com/resource/en/programming_manual/pm0214-stm32-cortexm4-mcus-and-mpus-programming-manual-stmicroelectronics.pdf) · [local copy](../stm-tutorials/official-docs/pm0214-stm32-cortexm4-mcus-and-mpus-programming-manual-stmicroelectronics.pdf)
2. J. Y.-T. Leung, J. Whitehead, *On the complexity of fixed-priority scheduling of periodic, real-time tasks*, Performance Evaluation 2(4), 1982, pp. 237–250.
3. FreeRTOS, *Mastering the FreeRTOS Real Time Kernel* (FreeRTOS-Kernel-Book). §4.5 task priorities; §7.8 interrupt nesting. [ch04](https://github.com/FreeRTOS/FreeRTOS-Kernel-Book/blob/main/ch04.md) · [ch07](https://github.com/FreeRTOS/FreeRTOS-Kernel-Book/blob/main/ch07.md)

References 1 and 3 were checked in the documents themselves. Reference 2 is the standard source for deadline-monotonic priority assignment; it was not re-read here.

---

**Back to:** [Goal 3: Ensure RTOS determinism](understand-deeper-from-config-to-optimization.md#goal-3-ensure-rtos-determinism)

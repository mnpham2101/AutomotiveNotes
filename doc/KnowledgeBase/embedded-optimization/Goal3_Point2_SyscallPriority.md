# Which interrupts may call FreeRTOS? The syscall priority problem

## The problem in one sentence

**FreeRTOS protects its own data by masking interrupts only up to a threshold, so an interrupt above that threshold that calls a FreeRTOS function can corrupt the kernel, and the failure appears only now and then.**

## How FreeRTOS protects itself on Cortex-M4

- A FreeRTOS critical section does **not** disable all interrupts. On the Cortex-M4F port, it writes `configMAX_SYSCALL_INTERRUPT_PRIORITY` into the `BASEPRI` register [1].
- `BASEPRI` blocks every interrupt with a priority value **greater than or equal to** its value. The value 0 has no effect [2, §2.1.3, Table 10].
- So interrupts with a **lower number** (more urgent) still run inside a kernel critical section. If they called the kernel, they could change a list the kernel is in the middle of updating.

FreeRTOS states the rule like this: an interrupt that uses the FreeRTOS API must have its priority "at or below" `configMAX_SYSCALL_INTERRUPT_PRIORITY`, in logical terms. Otherwise critical sections become ineffective, which "will result in intermittent failures" [3, §13.2].

## Three zones

With 4 priority bits and the limit set to 2:

| NVIC priority | Zone | May call `...FromISR`? | Delayed by kernel critical sections? |
| --- | --- | --- | --- |
| 0–1 | Above the limit | **No** — no FreeRTOS function at all | No. Zero jitter from the kernel |
| 2–14 | At or below the limit | Yes, only the `...FromISR` versions | Yes |
| 15 | Kernel: SysTick and PendSV | — | The port sets them to the lowest priority [1] |

- "A task cannot pre-empt an ISR" [3, §7.8]. So even a high-priority task waits for every interrupt.
- FreeRTOS suggests putting the most timing-critical work, such as motor control, **above** the limit, so that the kernel adds no jitter [3, §7.8].

## The numbers to configure

There are two forms of the same limit:

| Macro | Form | Used by |
| --- | --- | --- |
| `configLIBRARY_MAX_SYSCALL_INTERRUPT_PRIORITY` | Plain level, 0–15 | `NVIC_SetPriority()` in your code |
| `configMAX_SYSCALL_INTERRUPT_PRIORITY` | Level shifted into bits [7:4] | Written directly to `BASEPRI` by the port |

The kernel needs the **shifted** value [3, §7.8.1], because the STM32F411 implements only bits [7:4] of each priority byte [2, §4.3.7].

```c
/* FreeRTOSConfig.h (layout used by the FreeRTOS demos and CubeMX) */
#define configPRIO_BITS                               4      /* STM32F4: bits [7:4] */
#define configLIBRARY_LOWEST_INTERRUPT_PRIORITY       15
#define configLIBRARY_MAX_SYSCALL_INTERRUPT_PRIORITY  2

#define configKERNEL_INTERRUPT_PRIORITY \
    (configLIBRARY_LOWEST_INTERRUPT_PRIORITY << (8 - configPRIO_BITS))       /* 0xF0 */
#define configMAX_SYSCALL_INTERRUPT_PRIORITY \
    (configLIBRARY_MAX_SYSCALL_INTERRUPT_PRIORITY << (8 - configPRIO_BITS))  /* 0x20 */

#define configASSERT(x)  if ((x) == 0) { taskDISABLE_INTERRUPTS(); for (;;) { } }
```

This configuration is a sketch. It has not been compiled or run on the board.

## Why the limit must never be 0

- Interrupts start at priority 0 [2, §2.3.5].
- `BASEPRI = 0` means "mask nothing". A priority-0 interrupt can never be masked by `BASEPRI` [2, Table 10].
- So FreeRTOS refuses 0. The port asserts that the limit is not zero at start-up [1]. An interrupt that calls the kernel must never keep its default priority [3, §7.8.1].

## The project case

The project priorities are TIM2 = 2, IMU = 3, magnetometer = 4, watchdog = 5, UART = 6 ([1.17](<../stm-tutorials/1.17 stm_f411_data_path_architecture.md>)).

**With the limit at 5** (a common value in CubeMX projects):

- Only priorities 5 and 6 may call FreeRTOS.
- The IMU handler at 3 must not call `vTaskNotifyGiveFromISR()`. FreeRTOS gives exactly this example: with the limit at 5, priority 3 "is definitely invalid" [3, §13.2].

**Two ways to fix it:**

| Option | What changes | Benefit | Cost |
| --- | --- | --- | --- |
| A. Limit = 2 | All project handlers may call FreeRTOS | No renumbering. TIM2 can notify the sonar task | Kernel critical sections now delay TIM2 too |
| B. Limit = 3 | TIM2 stays above the limit | TIM2 has no kernel jitter | TIM2 cannot notify. It sets a flag that a task reads, or the IMU path picks it up |

[Goal 3](understand-deeper-from-config-to-optimization.md#goal-3-ensure-rtos-determinism) chooses A. It is safe only if the longest kernel critical section stays far below the 116 µs sonar deadline. The capture hardware has already latched the edge time; the deadline is only to read `CCR1` before the next edge. **Measure** the longest critical section with the cycle counter (see [the hidden latency problem](Goal2_Point6_LatencySources.md)); FreeRTOS does not publish a fixed number for it.

## Let the kernel check you

- With `configASSERT()` defined, the Cortex-M ports check the interrupt configuration automatically [3, §7.8.1].
- Every `...FromISR` call runs `vPortValidateInterruptPriority()`. It asserts that the current interrupt's priority value is greater than or equal to the limit [1].
- The same function asserts that priority grouping has no subpriority bits [1]. FreeRTOS asks that all bits be preemption priority [3, §13.2]. The project already uses `NVIC_SetPriorityGrouping(3)`.

FreeRTOS calls wrong interrupt priorities "the number one cause of support requests" [3, §13.2]. Keep `configASSERT()` enabled during development.

## Checklist

1. Which handlers call any FreeRTOS function? List them.
2. Is each of their priority values ≥ `configLIBRARY_MAX_SYSCALL_INTERRUPT_PRIORITY`?
3. Is every handler above the limit free of FreeRTOS calls, including calls hidden in driver callbacks?
4. Is the priority set before `NVIC_EnableIRQ()`?
5. Is `configASSERT()` defined?

## References

1. FreeRTOS-Kernel, Cortex-M4F GCC port: [`portmacro.h`](https://github.com/FreeRTOS/FreeRTOS-Kernel/blob/main/portable/GCC/ARM_CM4F/portmacro.h) (`vPortRaiseBASEPRI()`) and [`port.c`](https://github.com/FreeRTOS/FreeRTOS-Kernel/blob/main/portable/GCC/ARM_CM4F/port.c) (`xPortStartScheduler()` checks; `vPortValidateInterruptPriority()`; SysTick and PendSV priority).
2. STMicroelectronics, *PM0214 STM32 Cortex-M4 MCUs and MPUs programming manual, Rev 10*. §2.1.3 `BASEPRI`, Table 10; §2.3.5 exception priorities; §4.3.7 `NVIC_IPRx`. [PDF](https://www.st.com/resource/en/programming_manual/pm0214-stm32-cortexm4-mcus-and-mpus-programming-manual-stmicroelectronics.pdf) · [local copy](../stm-tutorials/official-docs/pm0214-stm32-cortexm4-mcus-and-mpus-programming-manual-stmicroelectronics.pdf)
3. FreeRTOS, *Mastering the FreeRTOS Real Time Kernel* (FreeRTOS-Kernel-Book). §7.8 interrupt nesting; §7.8.1 note to Cortex-M users; §13.2 interrupt priorities. [ch07](https://github.com/FreeRTOS/FreeRTOS-Kernel-Book/blob/main/ch07.md) · [ch13](https://github.com/FreeRTOS/FreeRTOS-Kernel-Book/blob/main/ch13.md). The older web page is [Running the RTOS on an ARM Cortex-M Core](https://www.freertos.org/RTOS-Cortex-M3-M4.html).

All three references were checked in the documents or source files themselves.

---

**Back to:** [Goal 3: Ensure RTOS determinism](understand-deeper-from-config-to-optimization.md#goal-3-ensure-rtos-determinism)

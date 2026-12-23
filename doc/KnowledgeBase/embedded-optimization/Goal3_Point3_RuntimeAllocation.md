# Does memory stay predictable? The run-time allocation problem

## The problem in one sentence

**Allocating memory while the system runs makes both the time of each call and its success depend on what happened before, so a design that passed a short bench test can fail after hours.**

## What goes wrong with `malloc()` in the periodic path

FreeRTOS lists the problems of general-purpose `malloc()` and `free()` [1, §3.1.4]:

| Problem | Effect on an ECU |
| --- | --- |
| Not deterministic: each call can take a different time | The worst response time cannot be bounded |
| Fragmentation: enough free memory, but not in one block | An allocation fails after hours, though the total is fine |
| Rarely thread-safe | Two tasks allocating at once can corrupt the heap |
| The heap can grow into other variables | Errors that are hard to trace back |

FreeRTOS also notes that critical systems often forbid dynamic allocation for these reasons: "non-determinism, memory fragmentation, and failed allocations" [1, §3.2.1].

## The rule: create everything before the scheduler starts

Two ways to follow it:

| Way | How | What you get |
| --- | --- | --- |
| Static allocation | `configSUPPORT_STATIC_ALLOCATION = 1`, then `xTaskCreateStatic()`, `xQueueCreateStatic()` | The linker places every object. No allocation failure at run time [1, §3.1.3] |
| `heap_1` at start-up only | Create objects before `vTaskStartScheduler()`, never delete them | `heap_1` "is always deterministic and cannot fragment memory" [1, §3.2.1] |

FreeRTOS summarises static allocation as "more deterministic", with no allocation failures to handle and no fragmentation [1, §3.1.3].

```c
/* IMU task and its queue, all memory fixed at link time */
#define IMU_STACK_WORDS  256U                    /* 1 KB; size it from measurement */

static StackType_t   s_imu_stack[IMU_STACK_WORDS];
static StaticTask_t  s_imu_tcb;
static uint8_t       s_q_storage[8U * sizeof(imu_sample_t)];
static StaticQueue_t s_q_ctrl;

void app_create(void)                            /* called once, before vTaskStartScheduler() */
{
    QueueHandle_t q = xQueueCreateStatic(8U, sizeof(imu_sample_t), s_q_storage, &s_q_ctrl);
    TaskHandle_t  t = xTaskCreateStatic(imu_task, "imu", IMU_STACK_WORDS, NULL,
                                        3U, s_imu_stack, &s_imu_tcb);
    configASSERT((q != NULL) && (t != NULL));
}
```

- With static allocation, the application must also supply the idle task's memory through `vApplicationGetIdleTaskMemory()`, and the timer task's memory if software timers are used.
- The queue in this sketch is only an example. [Goal 2](understand-deeper-from-config-to-optimization.md#goal-2-configure-for-correct-data-flow) uses its own lock-free queue from the interrupt.

This code is a sketch. It has not been compiled or run on the board.

## Size the stacks

Each task has its own stack. Interrupts use a separate one.

| Stack | Used by | What it must hold |
| --- | --- | --- |
| Process stack, one per task | The task in Thread mode | Deepest call chain + local variables + **one exception frame**, because the first interrupt stacks onto the current stack [2, §2.3.7] |
| Main stack, one only | All handlers: "In Handler mode, the processor always uses the main stack" [2, §2.1.2] | One frame and the locals of each handler that can be nested at the same time |

**Size of one exception frame** [2, §2.3.7, Figure 12]:

- 8 words (32 bytes) without floating-point state.
- With floating-point state, S0–S15 and FPSCR are added: 26 words (104 bytes) in total.

**Worst nesting in the project.** The levels in use are 2, 3, 4, 5, 6 and 15, plus a fault handler. Each level can preempt the ones below it, so up to seven handlers can be stacked on the main stack at once. Add one frame and the locals for each.

## Measure the stacks

| Tool | What it tells you | Limit |
| --- | --- | --- |
| `uxTaskGetStackHighWaterMark()` | The smallest free stack a task has had since it started. Near zero means near overflow [1, §13.3.1] | Only covers what ran during the test. The freertos.org API page gives the value in words |
| `configCHECK_FOR_STACK_OVERFLOW = 1` | Checks the stack pointer when a task is switched out [1, §13.3.3] | "Can miss stack overflows that occur between context switches" |
| `configCHECK_FOR_STACK_OVERFLOW = 2` | Also checks a 20-byte fill pattern at the end of the stack [1, §13.3.4] | Very unlikely to miss one, but possible |
| Linker map file | Size of `.data`, `.bss` and all static stacks | Static only. It cannot see recursion or function pointers |

- Run the high-water-mark test under the worst load: all sensors, full logging, and the deepest interrupt nesting you can force.
- Keep a margin. The overflow hook is called from an interrupt, and there is "no real way to recover from a stack overflow when it occurs" [1, §13.3.2].

## What static memory does not fix

Static memory makes **memory use** predictable. It does **not** make **execution time** predictable. These still change it:

- Interrupts and higher-priority tasks.
- Bus contention with DMA.
- Flash wait states and ART cache hits and misses (see [the stale data problem](Goal2_Point3_CacheUsage.md)).

So the worst response time still needs its own calculation. See [the worst response time problem](Goal3_Point5_WorstResponseTime.md).

## Budget check for the STM32F411

The chip has 128 KB of SRAM [3]. A first budget for the RTOS version *(stack sizes illustrative)*:

| Item | Size |
| --- | --- |
| Log ring ([1.16.3](<../stm-tutorials/1.16.3 stm_f411_uart_logger_ring.md>)) | 2,048 bytes |
| IMU queue, 8 × 24 bytes | 192 bytes |
| 4 task stacks of 1 KB | 4,096 bytes |
| Idle and timer task stacks | about 1,024 bytes |
| Main stack | 2,048 bytes |
| **Total** | **about 9.2 KB, 7% of SRAM** |

See [the unbudgeted resource problem](Goal4_Point1_ResourceBudget.md) for how to keep such a table alive.

## References

1. FreeRTOS, *Mastering the FreeRTOS Real Time Kernel* (FreeRTOS-Kernel-Book). §3.1.3 static and dynamic allocation; §3.1.4 problems of `malloc()`; §3.2.1 `heap_1`; §13.3 stack overflow. [ch03](https://github.com/FreeRTOS/FreeRTOS-Kernel-Book/blob/main/ch03.md) · [ch13](https://github.com/FreeRTOS/FreeRTOS-Kernel-Book/blob/main/ch13.md). API page: [uxTaskGetStackHighWaterMark](https://www.freertos.org/uxTaskGetStackHighWaterMark.html).
2. STMicroelectronics, *PM0214 STM32 Cortex-M4 MCUs and MPUs programming manual, Rev 10*. §2.1.2 stacks; §2.3.7 exception entry and Figure 12, stack frame. [PDF](https://www.st.com/resource/en/programming_manual/pm0214-stm32-cortexm4-mcus-and-mpus-programming-manual-stmicroelectronics.pdf) · [local copy](../stm-tutorials/official-docs/pm0214-stm32-cortexm4-mcus-and-mpus-programming-manual-stmicroelectronics.pdf)
3. STMicroelectronics, *STM32F411xC/E data sheet, DS10314 Rev 8*. Features: 128 Kbytes of SRAM. [PDF](https://www.st.com/resource/en/datasheet/stm32f411ce.pdf) · [local copy](../stm-tutorials/official-docs/DS10314_stm32f411ce.pdf)

References 1–3 were checked in the documents themselves. The unit of the high-water mark (words) comes from the FreeRTOS API page through search extracts only. The 26-word frame size with floating-point state is from the Armv7-M architecture; Figure 12 in reference 2 shows its contents.

---

**Back to:** [Goal 3: Ensure RTOS determinism](understand-deeper-from-config-to-optimization.md#goal-3-ensure-rtos-determinism)

# Who may touch shared data? The shared data problem

## The problem in one sentence

**When an interrupt or another task can run between instructions that belong together, shared data can lose an update, be read half-written, or stay locked while an urgent task waits.**

## Why one line of C is not one step

`count++` looks like one operation. The Cortex-M4 does it as three: load, add, store.

| Time | Main loop or task | Interrupt | `count` in memory |
| --- | --- | --- | --- |
| t0 | `LDR r0, [count]` → r0 = 5 | — | 5 |
| t1 | — | Preempts: `count++` | 6 |
| t2 | `ADD r0, #1` → r0 = 6 | — | 6 |
| t3 | `STR r0, [count]` | — | **6, but two increments happened** |

- One increment is lost. No flag is set.
- It happens only when the interrupt hits that window of a few cycles. A short test may never show it.

**`volatile` does not fix this.** It only forces the compiler to perform every access to the variable, in order. It does not make the three steps one step.

## Four problems

| Problem | Cause | Solution |
| --- | --- | --- |
| Lost update | `x++` in both an interrupt and a task | One writer per variable, or an atomic read-modify-write |
| Torn data | A structure read while it is written | Ownership flag, queue, or short critical section ([the torn sample problem](Goal2_Point2_TornSample.md)) |
| Priority inversion | A low task holds a lock that a high task needs, while a middle task runs | Mutex with priority inheritance; keep locks short; better, avoid the shared lock |
| Deadlock | Two tasks take two locks in opposite order | Always take locks in the same order; use a time-out |

## The solutions, best first

### 1. One writer per variable

- If only one context writes a variable, no update can be lost.
- The project uses this everywhere it can. For example, the watchdog writes `silent` and the main loop only reads it ([1.17.1](<../stm-tutorials/1.17.1 stm_f411_data_path_channel_contract.md>)).
- The queue in [Goal 2](understand-deeper-from-config-to-optimization.md#goal-2-configure-for-correct-data-flow) works the same way: the interrupt writes only `s_head`, the consumer writes only `s_tail`.

### 2. Atomic read-modify-write with `LDREX`/`STREX`

The Cortex-M4 has exclusive load and store instructions [1, §2.2.7]:

- `LDREX` reads the value and sets an exclusive tag.
- `STREX` writes only if the tag is still set, and returns 0 on success, 1 on failure.
- **Any exception clears the tag** [1, §2.2.7]. So if an interrupt ran in between, `STREX` fails and the code tries again.

```c
static inline void atomic_inc(volatile uint32_t *p)
{
    uint32_t v;
    do {
        v = __LDREXW(p) + 1U;          /* CMSIS intrinsics [1, §2.2.8] */
    } while (__STREXW(v, p) != 0U);    /* 1 = an interrupt came in between: retry */
}
```

- The project uses the same idea in `atomic_take()` to read and clear the alive counters ([1.17.1](<../stm-tutorials/1.17.1 stm_f411_data_path_channel_contract.md>)).
- No interrupt is blocked, so no other handler is delayed.

This code is a sketch. It has not been compiled or run on the board.

### 3. A short critical section

| Mechanism | What it blocks | Cost |
| --- | --- | --- |
| `PRIMASK = 1` (`__disable_irq()`) | All interrupts with configurable priority [1, §2.1.3] | Delays even the most urgent handler |
| `BASEPRI = level` | Only priority values ≥ level [1, §2.1.3, Table 10] | Interrupts above the level still run |
| `taskENTER_CRITICAL()` (FreeRTOS) | Uses `BASEPRI` with the syscall limit on Cortex-M4F [2] | Same as `BASEPRI`; nests correctly |

- The length of the longest critical section becomes **blocking time** `B` for every interrupt it masks. It enters the worst response time directly (see [the worst response time problem](Goal3_Point5_WorstResponseTime.md)).
- Keep it to a few instructions. The project's sections are under 1 µs ([1.17](<../stm-tutorials/1.17 stm_f411_data_path_architecture.md>)).

### 4. A mutex between tasks

Use a mutex when the protected work is too long for a critical section, such as a multi-byte bus transaction.

- Only between **tasks**. FreeRTOS mutexes "must not be used from interrupt service routines" [3, §8.3.3].
- Always give it back. Use a time-out when taking it.

## Priority inversion

The project as an RTOS, with three tasks: IMU (high), magnetometer (middle), logger (low). Suppose the IMU task and the logger share the UART through one mutex.

| Time | Logger (low) | Magnetometer (middle) | IMU (high) |
| --- | --- | --- | --- |
| t0 | Takes the UART mutex | — | — |
| t1 | — | — | Wakes, needs the mutex: **blocks** |
| t2 | Preempted | Runs its 0.5 ms of work | Still waiting |
| t3 | Runs again, gives the mutex | — | Finally runs |

- The high task now waits for the **middle** task, which does not even use the UART.
- If several middle tasks run, the wait has no bound. This is **unbounded priority inversion** [3, §8.3.2].

**Priority inheritance** raises the logger to the IMU's priority while it holds the mutex, so the middle task cannot run in between [3, §8.3.3; 4]. But FreeRTOS warns:

- It does not fix inversion; it only makes it time-bounded [3, §8.3.3].
- It "complicates system timing analysis, and it is not good practice to rely on it for correct system operation" [3, §8.3.3].
- The FreeRTOS version is basic. A task that holds several mutexes keeps its highest inherited priority until it has released all of them [3, §8.3.3].

**Better: no shared lock.** Give the resource one owner. FreeRTOS calls this a **gatekeeper task** [3, §8.4]. The project's logger already works this way: one module owns the UART, and others only put lines into its ring ([1.16.3](<../stm-tutorials/1.16.3 stm_f411_uart_logger_ring.md>)).

## Deadlock

Task A takes X then waits for Y. Task B takes Y then waits for X. Neither can continue [3, §8.3.4].

- Take locks in one fixed global order.
- Do not wait forever. FreeRTOS advises a time-out "a little longer than the maximum time it is expected to have to wait", so that a failure shows a design error [3, §8.3.4].

## How to test it

1. Raise one interrupt at a high rate. Increment a shared counter in the interrupt and in a task.
2. Count separately in each context with private counters.
3. Compare: shared counter = sum of private counters?
4. Replace the atomic increment with `count++`. After a long run the comparison should fail.

## References

1. STMicroelectronics, *PM0214 STM32 Cortex-M4 MCUs and MPUs programming manual, Rev 10*. §2.1.3 `PRIMASK` and `BASEPRI`, Table 10; §2.2.7 synchronization primitives; §2.2.8 CMSIS functions for exclusive access. [PDF](https://www.st.com/resource/en/programming_manual/pm0214-stm32-cortexm4-mcus-and-mpus-programming-manual-stmicroelectronics.pdf) · [local copy](../stm-tutorials/official-docs/pm0214-stm32-cortexm4-mcus-and-mpus-programming-manual-stmicroelectronics.pdf)
2. FreeRTOS-Kernel, Cortex-M4F GCC port, [`portmacro.h`](https://github.com/FreeRTOS/FreeRTOS-Kernel/blob/main/portable/GCC/ARM_CM4F/portmacro.h): `portDISABLE_INTERRUPTS()` is `vPortRaiseBASEPRI()`.
3. FreeRTOS, *Mastering the FreeRTOS Real Time Kernel* (FreeRTOS-Kernel-Book). §8.3.2 priority inversion; §8.3.3 priority inheritance; §8.3.4 deadlock; §8.4 gatekeeper tasks. [ch08](https://github.com/FreeRTOS/FreeRTOS-Kernel-Book/blob/main/ch08.md)
4. L. Sha, R. Rajkumar, J. P. Lehoczky, *Priority inheritance protocols: an approach to real-time synchronization*, IEEE Transactions on Computers 39(9), 1990, pp. 1175–1185.

References 1–3 were checked in the documents or source files themselves. Reference 4 is the original paper on priority inheritance; it was not re-read here.

---

**Back to:** [Goal 3: Ensure RTOS determinism](understand-deeper-from-config-to-optimization.md#goal-3-ensure-rtos-determinism)

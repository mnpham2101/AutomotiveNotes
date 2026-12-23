# How late can it be? The worst response time problem

## The problem in one sentence

**A test shows the worst case that happened to occur; only a calculation over all possible interference shows the worst case that can occur.**

## Terms

| Symbol | Meaning | Example: IMU task |
| --- | --- | --- |
| `C` | Worst execution time of the task alone | 1.0 ms *(illustrative)* |
| `T` | Period, or shortest time between two releases | 10 ms |
| `D` | Deadline, measured from the release | 10 ms |
| `B` | Longest time a **lower**-priority task or critical section can block it | 0.1 ms *(illustrative)* |
| `R` | Worst response time: release to finish | To calculate |

**Interference** is the time taken by higher-priority work that runs while the task is ready.

## The equation

For a task with fixed priority, preemptive scheduling [1, 2]:

```
R = B + C + Σ ceil(R / Tj) × Cj        (sum over every higher-priority task or interrupt j)
```

- `ceil(R / Tj)` is how many times task `j` can be released inside a window of length `R`.
- `R` appears on both sides. Solve it by repetition:
  1. Start with `R0 = B + C`.
  2. Put `R0` into the right side to get `R1`. Repeat.
  3. Stop when `R` no longer changes: that is the answer. Or stop when `R > D`: the deadline can be missed.
- The paper of Audsley et al. also adds release jitter and blocking from shared resources [2].

**Quick check first.** If the total CPU load `Σ C/T` is above 100%, the repetition never settles. Liu and Layland showed a simpler sufficient test for rate-monotonic priorities with `D = T`: the task set is schedulable if the load is at most `n × (2^(1/n) − 1)` [3]. For four tasks that is 75.7%. Above the bound the set may still be schedulable; then use the equation.

## Example 1: four tasks at 100 Hz

Task set from [Goal 4](understand-deeper-from-config-to-optimization.md#goal-4-balance-determinism-and-low-latency) *(execution times illustrative)*, `B = 0.1 ms` for all:

| Task | `T` | `C` | Load |
| --- | --- | --- | --- |
| IMU | 10 ms | 1.0 ms | 10.0% |
| Magnetometer | 33 ms | 0.5 ms | 1.5% |
| Sonar | 60 ms | 0.5 ms | 0.8% |
| Logger | 500 ms | 3.0 ms | 0.6% |

Logger: `R0 = 0.1 + 3.0 = 3.1 ms`. Each higher task fits once in 3.1 ms, so `R1 = 3.1 + 1.0 + 0.5 + 0.5 = 5.1 ms`. Each still fits once in 5.1 ms, so `R = 5.1 ms`. It settles after one step because the load is low.

## Example 2: the IMU at 1 kHz

Now the IMU runs every 1 ms and needs 0.5 ms (50% load). The others stay the same. Total load 52.9%.

| Step | IMU `ceil(R/1) × 0.5` | Magnetometer | Sonar | `R` for the logger |
| --- | --- | --- | --- | --- |
| R0 | — | — | — | 0.1 + 3.0 = **3.1 ms** |
| R1 | 4 × 0.5 = 2.0 | 0.5 | 0.5 | 3.1 + 3.0 = **6.1 ms** |
| R2 | 7 × 0.5 = 3.5 | 0.5 | 0.5 | 3.1 + 4.5 = **7.6 ms** |
| R3 | 8 × 0.5 = 4.0 | 0.5 | 0.5 | 3.1 + 5.0 = **8.1 ms** |
| R4 | 9 × 0.5 = 4.5 | 0.5 | 0.5 | 3.1 + 5.5 = **8.6 ms** |
| R5 | 9 × 0.5 = 4.5 | 0.5 | 0.5 | **8.6 ms** — settled |

- The logger's response time grows from 5.1 ms to 8.6 ms, although its own work did not change.
- Each time the window grows, more IMU releases fit into it. That is why it needs several steps.

## Interrupts count too

Every interrupt preempts every task. So add each interrupt as one more line in the sum, with its own `C` and shortest time between arrivals.

For the IMU task at 100 Hz *(handler times illustrative)*:

| Interrupt | Shortest time between arrivals | `C` | In a window of 1.1 ms |
| --- | --- | --- | --- |
| SysTick | 1 ms | 2 µs | 2 × 2 = 4 µs |
| EXTI1 + DMA2 Stream 0 (IMU) | 10 ms | 2 + 2 µs | 4 µs |
| TIM2 (sonar, 2 edges per measurement) | 60 ms | 2 × 3 µs | 6 µs |
| I2C3 and DMA1 Stream 2 (magnetometer) | 33 ms | 10 µs | 10 µs |
| **Sum** | | | **24 µs** |

Small here, but not zero. A handler that does too much shows up in every task's `R`.

**Kernel time is interference too.** Context switches and the tick handler belong in the sum, or in a margin added to `C`. Measure them on the target.

## Where `B` comes from

`B` is the longest single time that lower-priority work can hold the task back:

- The longest critical section with interrupts or the scheduler locked. See [the shared data problem](Goal3_Point4_SharedData.md).
- The longest time a lower task holds a mutex that this task needs. With priority inheritance it is bounded; without it, it may not be [4].
- For an interrupt: the longest handler at the **same** priority, because equal priorities do not preempt.

## Measured is not proven

| | Measured maximum | Calculated `R` |
| --- | --- | --- |
| Shows | The worst case seen in the test | The worst case the model allows |
| Misses | Rare alignments of releases | Anything not in the model |
| Use | Check that the model is right | Prove the deadline |

- The measured maximum must stay **below** the calculated `R`. If it does not, an assumption is wrong: a `C` is too small, or an interrupt or lock is missing.
- `C` itself usually comes from measurement plus a margin, with the cycle counter (see [the hidden latency problem](Goal2_Point6_LatencySources.md)). Static timing analysis tools can give a safe upper bound instead.

## Checklist

1. List every task and interrupt with `C`, `T`, `D` and priority.
2. Find `B` for each: longest critical section, mutex hold time, equal-priority handler.
3. Check the total load is below 100%.
4. Calculate `R` for each task; compare with `D`.
5. Measure, and check measured < calculated.
6. Write down the assumptions next to the result.

## References

1. M. Joseph, P. Pandya, *Finding response times in a real-time system*, The Computer Journal 29(5), 1986, pp. 390–395.
2. N. Audsley, A. Burns, M. Richardson, K. Tindell, A. Wellings, *Applying new scheduling theory to static priority pre-emptive scheduling*, Software Engineering Journal 8(5), 1993, pp. 284–292. [PDF copy](https://www.math.unipd.it/~tullio/RTS/2009/ABRTW-1993.pdf)
3. C. L. Liu, J. W. Layland, *Scheduling algorithms for multiprogramming in a hard-real-time environment*, Journal of the ACM 20(1), 1973, pp. 46–61.
4. L. Sha, R. Rajkumar, J. P. Lehoczky, *Priority inheritance protocols: an approach to real-time synchronization*, IEEE Transactions on Computers 39(9), 1990, pp. 1175–1185.

References 1–4 are the standard sources for response-time analysis, the utilisation bound and priority inheritance. Reference 2 was checked through search extracts (the analysis covers blocking and jitter). The others were not re-read here. The two worked examples are calculations with illustrative inputs.

---

**Back to:** [Goal 3: Ensure RTOS determinism](understand-deeper-from-config-to-optimization.md#goal-3-ensure-rtos-determinism)

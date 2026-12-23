# How fast does the backlog grow? The queue growth problem

## The problem in one sentence

**When the consumer is slower than the producer on average, the queue grows without limit, and a larger queue only changes when the loss starts and how old the data becomes.**

## Two rates decide everything

| Symbol | Meaning | IMU at 1 kHz |
| --- | --- | --- |
| `λ` | Arrival rate: samples produced per second | 1000 /s |
| `C` | Time the consumer needs per sample | 0.5 ms or 1.2 ms |
| `μ = 1 / C` | Service rate: samples the consumer can handle per second | 2000 /s or 833 /s |
| `ρ = λ / μ` | Utilisation of the consumer | 0.5 or 1.2 |

- **`ρ < 1`:** the consumer is faster on average. A queue can absorb a temporary stall, and it empties again afterwards.
- **`ρ ≥ 1`:** the queue grows by `λ − μ` samples per second, forever. A queue system is stable only when `ρ < 1` [1].

## Case 1: the consumer is too slow

`C = 1.2 ms`, so `μ = 833 /s` and the queue grows by `1000 − 833 = 167` samples per second.

| Queue size | Full after | Age of the oldest sample when full |
| --- | --- | --- |
| 8 | 8 / 167 ≈ **48 ms** | 8 / 833 ≈ 9.6 ms |
| 64 | 64 / 167 ≈ 383 ms | 64 / 833 ≈ 77 ms |
| 1000 | 1000 / 167 ≈ 6 s | 1000 / 833 ≈ 1.2 s |

- The age column uses **Little's law**: average time in a queue = average number in the queue / throughput [2]. When the queue is full, throughput is the consumer's rate `μ`.
- A queue of 1000 hides the problem for 6 seconds, then fails in the same way. Meanwhile it delivers data that is more than a second old to a control loop.
- **A larger queue is not a fix when `ρ ≥ 1`.** It only moves the failure later and makes the data older.

## Case 2: the consumer is fast enough, but stalls

`ρ < 1`, but sometimes the consumer stops, for example for a 5.2 ms log line.

**Backlog after a stall of length `S`:**

```
backlog = λ × S
```

**Time to catch up afterwards:** the queue drains at `μ − λ`.

```
catch-up time = λ × S / (μ − λ)
```

| `C` | `μ` | `ρ` | Backlog after 5.2 ms | Catch-up time |
| --- | --- | --- | --- | --- |
| 0.5 ms | 2000 /s | 0.50 | 5.2 → 6 samples | 5.2 ms |
| 0.8 ms | 1250 /s | 0.80 | 6 samples | 21 ms |
| 0.9 ms | 1111 /s | 0.90 | 6 samples | 47 ms |

- Catch-up time = 5.2 / (2000 − 1000) s = 5.2 ms, then 5.2 / 250 s ≈ 21 ms, then 5.2 / 111 s ≈ 47 ms.
- **Near `ρ = 1`, recovery gets very slow.** A second stall during the catch-up adds to the first. The queue then fills, although the average load is below 100%.
- So keep a margin on `ρ`, not only `ρ < 1`.

## Size the queue

For a temporary stall:

```
Q_min = ceil(λ × S_max)
```

- 5.2 ms at 1 kHz → at least 6 places. The project's sketch in Goal 2 uses 8.
- Add the stalls that can follow each other before the queue has drained, as shown in Case 2.
- Use a power of two for cheap index arithmetic.

## Watch the queue, not only the drops

A drop counter says that the queue overflowed. A **high-water mark** says how close it came, long before the first drop.

```c
static volatile uint32_t s_q_max;          /* highest occupancy seen */

/* In q_push(), after the full check, in the producer only */
uint32_t used = s_head - s_tail + 1U;
if (used > s_q_max)
    s_q_max = used;                        /* one writer: the producer */
```

- If `s_q_max` reaches the queue size during normal operation, the margin is gone.
- Report it with the other counters: `missed`, `dropped`, `OVR`.

This code is a sketch. It has not been compiled or run on the board.

## What to do when `ρ ≥ 1`

| Action | How | Effect |
| --- | --- | --- |
| Produce less | Lower the sample rate | `λ` down |
| Work less per sample | Shorter calculation; check the FPU is used | `C` down, `μ` up |
| Work per batch | Process several samples per wake-up | Overhead per sample down |
| Faster CPU | Higher clock; check the SPI prescaler again | `μ` up (see [the dominant constraint problem](Goal4_Point2_DominantConstraint.md)) |
| Drop on purpose | Choose what to lose, and count it | See [the drop policy problem](Goal5_Point2_DropPolicy.md) |

## How to test it

1. Make the consumer slower on purpose, in steps: 0.5, 0.8, 0.9, 1.0, 1.2 ms.
2. At each step, record `s_q_max`, `dropped` and the age of the samples (time stamp at use minus time stamp at the interrupt).
3. Compare with the tables above. Drops should start close to `C = 1.0 ms`.

## References

1. L. Kleinrock, *Queueing Systems, Volume 1: Theory*, Wiley, 1975. Stability of a single-server queue requires utilisation below 1.
2. J. D. C. Little, *A proof for the queuing formula: L = λW*, Operations Research 9(3), 1961, pp. 383–387.

References 1 and 2 are the standard sources for queue stability and Little's law; they were not re-read here. The tables are calculations with the project's figures; consumer times are illustrative.

---

**Back to:** [Goal 5: Stay correct under overload and faults](understand-deeper-from-config-to-optimization.md#goal-5-stay-correct-under-overload-and-faults)

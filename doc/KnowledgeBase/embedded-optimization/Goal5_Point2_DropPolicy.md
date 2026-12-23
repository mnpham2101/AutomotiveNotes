# Which sample do we lose? The drop policy problem

## The problem in one sentence

**When a buffer is full something must be lost, and if the code does not choose what, the choice is made by accident, often the worst one for that kind of data.**

## Three policies

| Policy | What happens when full | Use it for | Do not use it for |
| --- | --- | --- | --- |
| Drop oldest, keep newest | The oldest entry is replaced | Control values: only the current tilt matters | Data where every item counts |
| Drop newest, count it | The new entry is refused and counted | Simple hand-over, log lines | Control loops that need fresh data |
| Never drop: wait or stop | The producer is held back | Firmware updates, configuration, fault records | Sensors that do not wait |

## What the project already does

| Data | Policy | Where |
| --- | --- | --- |
| IMU sample, single slot | Drop newest, count `overrun` | [1.17.1](<../stm-tutorials/1.17.1 stm_f411_data_path_channel_contract.md>) |
| IMU queue of 8 (Goal 2 sketch) | Drop newest, count `s_dropped` | [Goal 2](understand-deeper-from-config-to-optimization.md#goal-2-configure-for-correct-data-flow) |
| Log line | Drop the whole line, count it; "nothing waits" | [1.16.3](<../stm-tutorials/1.16.3 stm_f411_uart_logger_ring.md>) |

- Dropping a **whole** log line is a policy too. A full ring never cuts a line in the middle ([1.16.3](<../stm-tutorials/1.16.3 stm_f411_uart_logger_ring.md>)).
- For the IMU, drop newest is simple, but it keeps **old** samples during an overload. A balancing system would prefer the newest.

## How to implement each policy

### Drop newest

This is the `q_push()` of Goal 2: if full, increment `s_dropped` and return. One writer per index, no lock.

### Drop oldest

**The trap.** In a single-producer, single-consumer queue, only the consumer writes `s_tail`. If the interrupt moved `s_tail` to make room, both sides would write it. That breaks the lock-free design.

**Three safe ways:**

| Way | How | Note |
| --- | --- | --- |
| Consumer skips | Producer drops newest when full; consumer reads everything waiting and **uses only the last** | Keeps one writer per index. Works when the consumer runs often |
| Mailbox of length 1 | FreeRTOS `xQueueOverwrite()` replaces the item in a full queue [1, §5.7.1] | "Must only be used with queues that have a length of one" [1, §5.7.1] |
| Latest-value slot | The producer always writes; a sequence number tells the consumer whether it read a complete copy | More code; see [the torn sample problem](Goal2_Point2_TornSample.md) |

```c
/* Consumer skips: keep only the newest sample */
imu_sample_t s, newest;
uint32_t got = 0U;
while (q_pop(&s)) {
    newest = s;
    got++;
}
if (got > 1U)
    skipped += got - 1U;                 /* old samples not used: count them */
if (got > 0U)
    imu_process(&newest);
```

This code is a sketch. It has not been compiled or run on the board.

### Never drop

- A **task** can wait for space, with a time-out. An **interrupt** cannot wait.
- So "never drop" needs a producer that can be held back:
  - I2C: the master stretches the clock while it waits for software ([1.17](<../stm-tutorials/1.17 stm_f411_data_path_architecture.md>)).
  - Firmware update over UART: stop acknowledging until there is space.
- A sensor that samples on its own clock cannot be held back. Its next sample replaces the data registers. Here "never drop" is impossible; only a larger buffer helps.

## Move the buffer into the sensor

The MPU-6500 has a **512-byte FIFO** with a byte counter, and it supports burst reads [2, §4.14].

- With accelerometer and gyroscope (12 bytes per sample), it holds 512 / 12 = 42 samples.
- At 1 kHz that is 42 ms of data, compared with 8 ms in the 8-sample queue in SRAM.
- One longer burst then replaces many short ones, which cuts the interrupt cost per sample.
- Cost: the data becomes older, and the driver must handle the FIFO counter and its overflow. See the register map before you design this.

## The effect depends on the data

| Data | Loss of one sample | Why |
| --- | --- | --- |
| Tilt from the accelerometer | Recovers with the next sample | Each sample is complete on its own |
| Angle integrated from the gyroscope | **The error stays** | Each sample adds to the sum |
| Distance from the sonar | Recovers with the next measurement | Each measurement is complete |

**Example: gyroscope integration with a fixed time step.**

- Rotation at 100 °/s, IMU at 1 kHz, five samples lost.
- With a fixed `dt = 1 ms`, the five missing steps are never added: the angle is 100 °/s × 5 ms = **0.5° short, for ever**.
- With `dt` from the time stamps (`t_now − t_last`), the next sample covers the 6 ms gap. The error is only the change in rate during the gap.

So the policy and the processing must match. Drop-tolerant processing uses time stamps, not sample counts.

## Count every drop by place

A policy without a counter turns a design decision into silent loss.

- One counter per buffer and per policy: `overrun`, `dropped`, `skipped`, `log_dropped`.
- See [the silent loss problem](Goal2_Point5_SampleLoss.md) for where to place them.

## Checklist

1. For each buffer: what happens when it is full?
2. Does the policy fit the data: newest for control, all for records?
3. Does the processing survive a gap: time stamps instead of a fixed `dt`?
4. Is every drop counted and reported?

## References

1. FreeRTOS, *Mastering the FreeRTOS Real Time Kernel* (FreeRTOS-Kernel-Book), §5.7 mailboxes; §5.7.1 `xQueueOverwrite()`. [ch05](https://github.com/FreeRTOS/FreeRTOS-Kernel-Book/blob/main/ch05.md)
2. InvenSense, *MPU-6500 Product Specification, PS-MPU-6500A-01 Rev 1.3*, §4.14 FIFO. [PDF copy](https://cdn.eicom.ru/media/PDF/8196992.pdf)

References 1 and 2 were checked in the documents themselves. The gyroscope example is a calculation.

---

**Back to:** [Goal 5: Stay correct under overload and faults](understand-deeper-from-config-to-optimization.md#goal-5-stay-correct-under-overload-and-faults)

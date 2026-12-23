# How do we get back? The fault recovery problem

## The problem in one sentence

**A fault that is detected but not brought to a defined state, and then carefully released, is only a logged surprise; recovery needs detection, a bounded reaction and a qualified return.**

## Three steps

| Step | Question | Bad answer |
| --- | --- | --- |
| Detect | How do we know something is wrong? | "It looks odd in the log" |
| React | What do we do, and how fast? | Reset the whole board for every fault |
| Return | When do we trust the channel again? | At the first good sample |

## 1. Detect

| Signal | What it catches | Source |
| --- | --- | --- |
| Sequence gap | Samples lost after the first interrupt | [The silent loss problem](Goal2_Point5_SampleLoss.md) |
| Time-out | Sensor or link stopped | Alive window, [1.23](<../stm-tutorials/1.23 stm_f411_watchdog.md>) |
| SPI `OVR` | Received byte not read in time; the following bytes are lost | [1, §20.3.10] |
| SPI `MODF` | Master mode fault; the SPI disables itself | [1, §20.3.10] |
| DMA `TEIF` | Bus error during a DMA access | [1, §9.3.18] |
| DMA `FEIF`, `DMEIF` | FIFO overrun or underrun, direct mode error | [1, §9.3.18] |
| I2C `AF`, `BERR`, `ARLO` | No acknowledge, misplaced start or stop, lost arbitration | [1, §18.3.4] |
| Impossible value | Broken wire or sensor: every byte 0x00 or 0xFF, wrong `WHO_AM_I` | `WHO_AM_I` = 0x70 ([1.18.1](<../stm-tutorials/1.18.1 stm_f411_imu_spi_dma_spi_init.md>)) |

**Error flags need an enabled interrupt or a check.** The DMA raises an interrupt only if `TEIE`, `FEIE` or `DMIE` is set [1, §9.3.18]. SPI and I2C errors need `ERRIE` or `ITERREN` [1, §20.3.10, §18.3.4].

## 2. React: a ladder, cheapest first

| Level | Reaction | Use when | Time |
| --- | --- | --- | --- |
| 1 | Discard the sample | One bad value, one sequence gap | None |
| 2 | Restart the transfer | DMA or SPI error, flags cleared | Microseconds |
| 3 | Re-initialise the peripheral | Error repeats, or `MODF` | Under a millisecond |
| 4 | Reset the sensor | Peripheral fine, sensor silent or wrong `WHO_AM_I` | Sensor start-up time |
| 5 | Safe state for this channel | Fault stays after levels 1–4, or detection time used up | Microseconds |
| 6 | Reset the MCU | Software itself stopped | IWDG timeout plus start-up |

- **Escalate by counting.** For example: three restarts in one second → re-initialise. Every level has a counter.
- **Bound each level in time.** The detection and reaction together must fit the FTTI (see [the fault reaction time problem](Goal4_Point3_FaultReactionTime.md)). If recovery takes too long, go to the safe state first and recover from there.
- **One dead sensor is not a dead ECU.** The project holds only the silent channel safe and keeps the others running ([1.23](<../stm-tutorials/1.23 stm_f411_watchdog.md>)).

**What the hardware does for you, and what it does not:**

| Error | Hardware action | Software must |
| --- | --- | --- |
| SPI `MODF` | Clears `SPE` and `MSTR`: the SPI stops and becomes a slave [1, §20.3.10] | Clear `MODF` (read `SPI_SR`, then write `SPI_CR1`), then restore `SPE` and `MSTR` |
| SPI `OVR` | Keeps the old byte; later bytes are lost [1, §20.3.10] | Read `SPI_DR`, then `SPI_SR`, to clear it; discard the burst |
| DMA `TEIF`/`FEIF` from a wrong burst or FIFO setting | Clears the stream's `EN` bit [1, §9.3.18] | Fix the configuration; it is a design error |
| DMA `FEIF`/`DMEIF` from overrun or underrun | Stream keeps running; no data lost [1, §9.3.18] | Decide whether to stop the stream |
| I2C `AF` as controller | Sets the flag only | Generate a stop or repeated start [1, §18.3.4] |
| I2C `BERR` as controller | Lines not released [1, §18.3.4] | Decide whether to abort the transfer |

**Resetting the MPU-6500.** The project resets it through `PWR_MGMT_1` (`H_RESET`), waits for start-up, selects SPI only and checks `WHO_AM_I` ([1.18.1](<../stm-tutorials/1.18.1 stm_f411_imu_spi_dma_spi_init.md>)). Reuse that start-up sequence for recovery, instead of writing a second one.

## 3. Return: qualify before you trust

Releasing the safe state at the first good sample makes a channel flap between `SILENT` and `RECOVERED` when the fault is intermittent, such as a loose wire.

**Debounce the return.** AUTOSAR's Diagnostic Event Manager does this with a counter per event [2, §7.3.3.1]:

- A failed result moves the counter up by a step; a passed result moves it down [2, Dem418, Dem419].
- The event becomes "failed" or "passed" only when the counter reaches its threshold [2, Dem416, Dem417].

The same idea for one sensor channel:

```c
#define FAIL_LIMIT  3      /* bad samples in a row before the channel is held safe */
#define PASS_LIMIT  10     /* good samples in a row before it is released: 100 ms at 100 Hz */

typedef struct { int16_t cnt; uint8_t safe; } qual_t;

static void qualify(qual_t *q, int good)
{
    if (good) {
        q->cnt = (q->cnt > 0) ? 0 : q->cnt;      /* a good sample ends a failing run */
        if (--q->cnt <= -PASS_LIMIT) { q->cnt = -PASS_LIMIT; q->safe = 0U; }
    } else {
        q->cnt = (q->cnt < 0) ? 0 : q->cnt;      /* a bad sample ends a passing run */
        if (++q->cnt >= FAIL_LIMIT)  { q->cnt = FAIL_LIMIT;  q->safe = 1U; }
    }
}
```

- The limits are examples. Set them from the FTTI for failing, and from the fault's typical duration for passing.
- The project today releases a silent channel after one window with samples ([1.23.1](<../stm-tutorials/1.23.1 stm_f411_watchdog_sw.md>)). A pass limit is a possible improvement.

This code is a sketch. It has not been compiled or run on the board.

## The channel states

```
NORMAL ──bad──▶ SUSPECT ──FAIL_LIMIT bad in a row──▶ SAFE
  ▲  ▲             │                                   │
  │  └────good─────┘                          restart or reset
  │                                                    ▼
  └──────────PASS_LIMIT good in a row────────── RECOVERING
                                    (one bad sample: back to SAFE)
```

Log every change of state with a time stamp and a reason. The log then shows the whole fault, not only its end.

## How to test it

Inject each fault and check the reaction against a prediction ([1.22.3](<../stm-tutorials/1.22.3 stm_f411_fault_handling_inject.md>), [1.23](<../stm-tutorials/1.23 stm_f411_watchdog.md>)):

| Fault injected | Expected |
| --- | --- |
| Pull the MISO wire | Bytes read as 0xFF or 0x00; plausibility check fails; channel safe |
| Pull the INT wire | Time-out; `SILENT`; output safe within the detection time |
| Touch the INT wire on and off quickly | No flapping: the pass limit holds the channel safe |
| Enable a test stream in FIFO mode with a burst size that does not fit the FIFO threshold [1, §9.3.18] | `TEIF` or `FEIF`, stream disabled by hardware, error counted |
| Stop the main loop | IWDG reset; reset cause logged at start-up |

## References

1. STMicroelectronics, *RM0383 STM32F411xC/E Reference Manual, Rev 4*. §9.3.18 DMA error management; §18.3.4 I2C error conditions; §20.3.10 SPI error flags. [PDF](https://www.st.com/resource/en/reference_manual/rm0383-stm32f411xce-advanced-armbased-32bit-mcus-stmicroelectronics.pdf) · [local copy](../stm-tutorials/official-docs/rm0383-stm32f411xce-advanced-armbased-32bit-mcus-stmicroelectronics.pdf)
2. AUTOSAR, *Specification of Diagnostic Event Manager*, R4.0 Rev 3, §7.3.3.1 counter based debounce algorithm, requirements Dem414–Dem421. [PDF](https://www.autosar.org/fileadmin/standards/R4.0.3/CP/AUTOSAR_SWS_DiagnosticEventManager.pdf)

References 1 and 2 were checked in the documents themselves.

---

**Back to:** [Goal 5: Stay correct under overload and faults](understand-deeper-from-config-to-optimization.md#goal-5-stay-correct-under-overload-and-faults)

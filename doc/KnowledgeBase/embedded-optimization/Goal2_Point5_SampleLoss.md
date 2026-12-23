# Where can samples be lost, and how do we notice? The silent loss problem

## The problem in one sentence

**A sample can be lost at every hand-over, and nothing reports it unless you add a counter there.**

## The path and its loss points

```
sensor register ─①→ SPI_DR ─②→ DMA buffer        ③ new INT while a burst runs
                                    │
                                    ④ hand-over to the main loop
                                    ▼
                               application
```

| # | Place | Cause | How to detect it | How to reduce it |
| --- | --- | --- | --- | --- |
| ① | Sensor register | Read too late, so a new sample replaces the old one | Time between samples | Start the read from the INT pin |
| ② | `SPI_DR` | Received byte not read before the next one | `OVR` flag; the new byte is lost [1] | DMA for receive, enabled before transmit |
| ③ | Transfer start | New INT while a burst is still running | `s_missed` counter | Shorter burst or lower rate |
| ④ | Hand-over | Main loop has not taken the last sample | `overrun` counter | Queue, or faster consumer |
| — | DMA transfer | Bus error; the sample is discarded | `s_dma_errors` counter | Find the cause; do not only count |

## What the project counts today

From [1.18.2](<../stm-tutorials/1.18.2 stm_f411_imu_spi_dma_burst.md>) and [1.17.1](<../stm-tutorials/1.17.1 stm_f411_data_path_channel_contract.md>):

| Counter | Covers | Still missing |
| --- | --- | --- |
| `s_missed` | ③ | — |
| `g_chan[CH_A].overrun` | ④ | — |
| `s_dma_errors` | DMA transfer error | — |
| `alive` | No sample at all in a 100 ms window | A few lost samples |
| — | ① and ② | A time stamp check, and a test of `SPI1->SR & SPI_SR_OVR` |

## Add a sequence number and a time stamp

SPI has no sequence number and no acknowledgement. **Add your own**, in the first interrupt:

```c
static volatile uint32_t s_edges;          /* data-ready edges seen */

void EXTI1_IRQHandler(void)
{
    EXTI->PR = EXTI_PR_PR1;
    uint32_t seq = ++s_edges;              /* count before any reason to give up */
    uint32_t t   = time_us();              /* your own microsecond time base */
    ...                                    /* store seq and t with the sample */
}
```

The consumer then checks both:

```c
if (s.seq != last_seq + 1U)
    lost += s.seq - last_seq - 1U;         /* samples lost after the first interrupt */
if (s.t_us - last_t > 15000U)              /* 1.5 periods at 100 Hz */
    late++;                                /* also catches merged or missing edges */
last_seq = s.seq;
last_t   = s.t_us;
```

| Situation | Sequence number | Time stamp |
| --- | --- | --- |
| Sample dropped at ③ or ④ | Shows a gap | Shows a gap |
| Two edges merge because the interrupt is blocked for a full period | **No gap** | Shows a gap |
| Sensor stops | No new number | No new value; use a timeout |

This code is a sketch. It has not been compiled or run on the board.

## State the limit of "no loss"

A claim needs a rate and a longest stall, for example: *no loss at 100 samples/s, if the consumer never stalls longer than 10 ms.*

With one slot, the consumer must take each sample before the next one arrives:

| Sample rate | Longest safe stall | 5.2 ms log line sent by polling |
| --- | --- | --- |
| 100 Hz | about 10 ms | One is safe; two in a row are not |
| 1 kHz | about 1 ms | Loses up to 6 samples |

## Test each counter

A counter that has never moved is not proven.

| Counter | How to force it |
| --- | --- |
| `overrun` | Comment out `chan_release(CH_A)` |
| `s_missed` | Raise the sample rate above what one burst allows, or slow the SPI clock |
| `OVR` | Receive by polling and add a delay |
| Time stamp check | Disable interrupts for longer than one period |

## References

1. STMicroelectronics, *RM0383 STM32F411xC/E Reference Manual*, §20 SPI overrun error. [PDF](https://www.st.com/resource/en/reference_manual/rm0383-stm32f411xce-advanced-armbased-32bit-mcus-stmicroelectronics.pdf)

---

**Back to:** [Goal 2: Configure for correct data flow](understand-deeper-from-config-to-optimization.md#goal-2-configure-for-correct-data-flow)

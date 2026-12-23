# Can the CPU read the buffer while DMA writes it? The torn sample problem

## The problem in one sentence

**The hardware lets the CPU read a buffer that DMA is writing, so the CPU can get half of the new sample and half of the old one.**

## Why the hardware does not stop it

- The CPU and the DMA are both bus masters. Each one can access SRAM.
- The bus matrix only decides **who goes first** for each access [1].
- It does not know that 15 bytes belong together. Nothing locks the buffer.

## How a sample gets torn

The MPU-6500 sends each axis as two bytes, high byte first. The DMA writes them to SRAM one byte at a time.

| Time | DMA | CPU | What the CPU has |
| --- | --- | --- | --- |
| t0 | Buffer holds sample N | — | — |
| t1 | Writes X of sample N+1 | — | — |
| t2 | — | Reads X | X from **N+1** |
| t3 | — | Reads Y and Z | Y and Z from **N** |
| t4 | Writes Y and Z of sample N+1 | — | Too late |

- The CPU now has a sample that never existed.
- It can happen inside **one value** too: a new high byte with an old low byte.
- No error flag is set. The value often looks reasonable.
- It happens rarely, and the timing changes when you add a breakpoint or a log line.

## The solution: ownership

**Only one side may use the buffer at a time.** A flag says who owns it.

| Step | Owner |
| --- | --- |
| DMA fills the buffer | DMA |
| Complete interrupt runs, `ready = 1` | Moves to the CPU |
| CPU copies the data, `ready = 0` | Returns to the producer |

The project does this in [1.17.1](<../stm-tutorials/1.17.1 stm_f411_data_path_channel_contract.md>) with two buffers:

| Buffer | Owned by | Purpose |
| --- | --- | --- |
| `s_burst_rx` | DMA, from burst start to the complete interrupt | Receives the SPI bytes |
| `s_sample` | The interrupt while `ready = 0`, the main loop while `ready = 1` | Hands the sample to the main loop |

```c
/* Producer: DMA complete interrupt */
if (chan_free(CH_A)) {          /* the main loop is not using s_sample */
    copy(s_sample, s_burst_rx);
    chan_publish(CH_A);         /* __DMB(), then ready = 1 */
} else {
    chan_drop(CH_A);            /* count it; do not touch s_sample */
}

/* Consumer: main loop */
if (chan_ready(CH_A)) {
    copy(local, s_sample);
    chan_release(CH_A);         /* __DMB(), then ready = 0 */
    process(local);             /* slow work uses the copy */
}
```

- `__DMB()` stops the compiler from moving the copy to the other side of the flag.
- `volatile` on the flag alone does not protect the ordinary buffer next to it.

## Which buffer method to use

| Method | How it works | Good when | Limit |
| --- | --- | --- | --- |
| Copy to a second buffer | Interrupt copies after the transfer ends | Small samples, such as this sensor | Costs CPU time per byte |
| Swap two pointers | DMA gets the other buffer next time | Large blocks | The consumer must finish before the next swap |
| Hardware double-buffer mode | The DMA switches between two memory addresses [1] | Continuous streams, such as an ADC | Turns on circular mode |
| Circular mode with half and complete interrupts | One buffer used as two halves | Continuous streams on channels without double buffer | The consumer must finish within half a buffer time |

**Why the SPI sensor does not use double-buffer mode**

- Double-buffer mode turns on circular mode automatically [1].
- Each MPU-6500 read needs its own chip-select low and high, and a new start address.
- So the stream runs in normal mode and software copies the data.

**Ownership also has a time limit.** With hardware double buffering, the DMA does not wait for the consumer. A consumer that is too slow gets torn data again.

## How to test it

1. Make the consumer slow on purpose: add a delay between reading X and reading Z.
2. Send a known pattern, for example the same counter value in every byte of one sample.
3. Check that all bytes of each sample match.
4. Remove the ownership flag and run again. The check should now fail.

## References

1. STMicroelectronics, *RM0383 STM32F411xC/E Reference Manual*, §2.1 bus matrix; §9.3 DMA, double-buffer mode. [PDF](https://www.st.com/resource/en/reference_manual/rm0383-stm32f411xce-advanced-armbased-32bit-mcus-stmicroelectronics.pdf)

---

**Back to:** [Goal 2: Configure for correct data flow](understand-deeper-from-config-to-optimization.md#goal-2-configure-for-correct-data-flow)

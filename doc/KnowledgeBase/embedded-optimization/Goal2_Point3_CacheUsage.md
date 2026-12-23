# How to use the cache? The stale data problem

## The problem in one sentence

**A cache keeps a private copy of memory, and DMA does not update that copy, so the CPU or the DMA can use old data.**

The STM32F411 does not have this problem for SRAM. A larger chip can.

## What the STM32F411 has

| Memory | Cache between CPU and memory? | Cache care for DMA? |
| --- | --- | --- |
| SRAM | No. The Cortex-M4 has no data cache here | **None needed** |
| Flash | Yes, the ART accelerator [1] | None for normal use; see below after programming flash |

**The ART accelerator**

- 64 lines of instruction cache and 8 lines of data cache, 128 bits each, plus prefetch [1].
- The data cache holds constants read from flash, not variables in SRAM.
- It hides flash wait states. At 16 MHz there are none. At 100 MHz and 3.3 V there are 3 [1].
- It is controlled by `FLASH_ACR`: `PRFTEN`, `ICEN`, `DCEN`.

```c
/* Before raising the CPU clock: wait states first, caches on */
FLASH->ACR = FLASH_ACR_PRFTEN | FLASH_ACR_ICEN | FLASH_ACR_DCEN
           | FLASH_ACR_LATENCY_3WS;          /* 100 MHz at 2.7 to 3.6 V */
```

**One exception: firmware that writes flash**, such as a bootloader. The cache can still hold the old contents after an erase or program. Reset the data cache (`DCRST`, with the cache disabled) before reading the new data back [1].

**Effect on timing.** A cache hit is fast and a miss is slow. The same code can take different times. Include misses in a worst-case figure.

## What changes with a data cache (Cortex-M7)

| Direction | What goes wrong | Fix |
| --- | --- | --- |
| DMA writes, CPU reads | CPU reads the old copy from the cache | **Invalidate** the lines before the CPU reads |
| CPU writes, DMA reads | New data is still in the cache; DMA sends the old SRAM contents | **Clean** the lines before DMA starts |

```c
/* Transmit: CPU fills, DMA reads */
SCB_CleanDCache_by_Addr((uint32_t *)tx, sizeof tx);
start_dma_tx();

/* Receive: DMA fills, CPU reads (call in the complete interrupt) */
SCB_InvalidateDCache_by_Addr((uint32_t *)rx, sizeof rx);
process(rx);
```

**Alignment matters.** The cache works on whole lines of 32 bytes.

- Align each DMA buffer to 32 bytes.
- Make its size a multiple of 32 bytes.
- If another variable shares the line, invalidating it can throw that variable's new value away.

```c
static uint8_t rx[32] __attribute__((aligned(32)));   /* 15 bytes used, 32 reserved */
```

## Three ways to solve it

| Method | Benefit | Cost |
| --- | --- | --- |
| Clean and invalidate by address | Cache stays on for the buffer | Easy to forget; needs alignment |
| Non-cacheable region, set with the MPU | No maintenance calls | Every CPU access to the buffer is slower |
| Memory outside the cache, such as DTCM | Fast and no maintenance | Not every DMA controller can reach it [2] |

## Decision for a new chip

1. Is there a data cache between the CPU and the buffer?
2. Can the DMA controller reach that memory at all?
3. If cached: maintenance, or a non-cacheable region?

See [Goal 6](understand-deeper-from-config-to-optimization.md#goal-6-move-to-cached-and-multicore-chips) for multicore effects.

## References

1. STMicroelectronics, *RM0383 STM32F411xC/E Reference Manual*, §3.4 ART accelerator and flash read latency. [PDF](https://www.st.com/resource/en/reference_manual/rm0383-stm32f411xce-advanced-armbased-32bit-mcus-stmicroelectronics.pdf)
2. ST Community, *DMA is not working on STM32H7 devices*. [Link](https://community.st.com/t5/stm32-mcus/dma-is-not-working-on-stm32h7-devices/ta-p/49498)

---

**Back to:** [Goal 2: Configure for correct data flow](understand-deeper-from-config-to-optimization.md#goal-2-configure-for-correct-data-flow)

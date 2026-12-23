# Why a faster CPU clock can make SPI slower: the prescaler resolution problem

## The problem in one sentence

**The SPI prescaler only divides by powers of 2, so after a clock change the fastest legal SPI clock can be well below the device limit.**

## Clock tree

The SPI clock is not the CPU clock. It is divided down in stages:

| Stage | Clock | Set by | STM32F411 maximum [1] | This project |
| --- | --- | --- | --- | --- |
| CPU | SYSCLK | HSI at reset, or PLL | 100 MHz | 16 MHz |
| AHB bus (core, memory, DMA) | HCLK | AHB prescaler, `RCC_CFGR[7:4]` | 100 MHz | 16 MHz (÷1) |
| APB1 bus | PCLK1 | APB1 prescaler, `RCC_CFGR[12:10]` | **50 MHz** | 16 MHz (÷1) |
| APB2 bus (feeds SPI1) | PCLK2 | APB2 prescaler, `RCC_CFGR[15:13]` | **100 MHz** | 16 MHz (÷1) |
| SPI1 wire | SCK | `SPI1_CR1` BR, bits 5:3: ÷2 to ÷256 [2] | 25 MHz [1] | 1 MHz (÷16) |

- SPI1 is on **APB2**, so it can receive the full 100 MHz.
- The 50 MHz limit is for APB1. At 100 MHz, APB1 needs ÷2, but APB2 does not.
- The device on the wire has its own limit, which is usually the lowest one.

## The MPU-6500 has two limits

| Access | Maximum SCK [3] |
| --- | --- |
| All registers, including configuration | **1 MHz** |
| Reading sensor and interrupt registers | **20 MHz** |

The 1 MHz limit always applies to writing registers. The 15-byte sample read covers sensor registers only, so it **may** run faster.

## The trap: one SPI clock for everything

If the driver sets one prescaler at start-up and never changes it, 1 MHz is the limit for every transfer. Then the CPU clock decides what you really get.

15 bytes = 120 bits. PCLK2 = HCLK (APB2 ÷1).

| CPU clock | Prescaler needed | SCK | 15-byte read | Result |
| --- | --- | --- | --- | --- |
| 16 MHz | ÷16 | 1.000 MHz | 120 µs | Exact |
| 32 MHz | ÷32 | 1.000 MHz | 120 µs | Exact |
| 48 MHz | ÷64 | 0.750 MHz | 160 µs | ÷32 gives 1.5 MHz, too fast |
| 64 MHz | ÷64 | 1.000 MHz | 120 µs | Exact |
| 84 MHz | ÷128 | 0.656 MHz | 183 µs | ÷64 gives 1.31 MHz, too fast |
| 100 MHz | ÷128 | 0.781 MHz | 154 µs | ÷64 gives 1.56 MHz, too fast |

- Raising the CPU from 16 to 100 MHz makes this read **28% slower**.
- The result is exact only when `PCLK2 = 1 MHz × a power of 2`.
- An APB2 prescaler does not help. It is also a power of 2: 100 ÷ 2 ÷ 64 is the same 0.781 MHz.

## Solutions

### 1. Use two SPI clocks (best for this sensor)

Configure the sensor at 1 MHz or below. Then switch to a faster clock for the sensor data reads.

| CPU clock | Register setup | Data read, at most 20 MHz | 15-byte read |
| --- | --- | --- | --- |
| 16 MHz | ÷16 = 1.000 MHz | ÷2 = 8 MHz | 15 µs |
| 100 MHz | ÷128 = 0.781 MHz | ÷8 = 12.5 MHz | 9.6 µs |

```c
/* After all sensor registers are written, with the SPI idle */
while (SPI1->SR & SPI_SR_BSY) { }
SPI1->CR1 &= ~SPI_CR1_SPE;
SPI1->CR1 = (SPI1->CR1 & ~SPI_CR1_BR) | SPI_CR1_BR_1;   /* 010 = PCLK2 / 8, for 100 MHz */
SPI1->CR1 |= SPI_CR1_SPE;
```

- Switch back before the next register write.
- Do not change the prescaler during a transfer.
- **Check the wiring.** A clock that is legal on the data sheet can still fail on long jumper wires. Verify with a logic analyser or oscilloscope.
- Treat other registers, such as the FIFO, as 1 MHz unless the data sheet says otherwise.

This code is a sketch. It has not been compiled or run on the board. The project currently uses 1 MHz for both.

### 2. Choose a CPU clock that divides evenly

If only one SPI clock is possible, pick 16, 32 or 64 MHz for a 1 MHz target.

### 3. Accept the slower clock

Calculate the cost first:

```
read time = bits / SCK
extra     = 120 / 0.781 − 120 / 1.000 = 154 − 120 = 34 µs per sample
```

At 100 samples/s, that is 3.4 ms of bus time each second, or 0.34%. It matters little here. It matters more at 1 kHz or with a tight latency budget. With DMA, the CPU does not wait during this time, but the sample arrives later.

## Questions to ask for any device

1. What is the device limit, and is it different for different registers?
2. What is the clock that feeds the peripheral, not the CPU clock?
3. What is the largest legal SCK from the available prescalers?
4. Does the transfer time still fit the budget?

## References

1. STMicroelectronics, *STM32F411xC/E data sheet, DS10314 Rev 8*. Clocks and reset: AHB and APB2 up to 100 MHz, APB1 up to 50 MHz; SPI1/4/5 clock up to 25 MHz under the listed conditions. [PDF](https://www.st.com/resource/en/datasheet/stm32f411ce.pdf)
2. STMicroelectronics, *RM0383 STM32F411xC/E Reference Manual*, §20.5.1 `SPI_CR1`, BR bits. [PDF](https://www.st.com/resource/en/reference_manual/rm0383-stm32f411xce-advanced-armbased-32bit-mcus-stmicroelectronics.pdf)
3. InvenSense, *MPU-6500 Product Specification, PS-MPU-6500A-01 Rev 1.3*. SPI interface description; Tables 7 and 8, SPI timing. [PDF copy](https://cdn.eicom.ru/media/PDF/8196992.pdf)

---

**Back to:** [Goal 2: Configure for correct data flow](understand-deeper-from-config-to-optimization.md#goal-2-configure-for-correct-data-flow)

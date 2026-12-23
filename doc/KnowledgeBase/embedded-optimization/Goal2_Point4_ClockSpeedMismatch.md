# How to reconcile different clock speeds? The speed mismatch problem

## The problem in one sentence

**The CPU, the buses, the SPI wire and the application all run at different speeds, so each boundary needs something that makes the faster side wait or the slower side catch up.**

## How different the speeds are

At 16 MHz CPU and 1 MHz SPI:

| Event | Time | CPU cycles |
| --- | --- | --- |
| One CPU cycle | 62.5 ns | 1 |
| One SPI bit | 1 µs | 16 |
| One SPI byte | 8 µs | 128 |
| One 15-byte IMU read | 120 µs | 1,920 |
| One IMU sample period at 100 Hz | 10 ms | 160,000 |

## Four layers

| Layer | Boundary | What it solves |
| --- | --- | --- |
| Data register and flags | Wire ↔ bus | The slow side says when one byte is ready |
| AHB/APB bridge | Fast bus ↔ peripheral bus | Connects the two clock domains |
| DMA | Peripheral ↔ CPU | Waits for each byte instead of the CPU |
| Buffer or queue | Producer ↔ consumer | Absorbs a temporary difference in rate |

### 1. Data register and flags

- `TXE = 1`: the transmit buffer can take the next byte.
- `RXNE = 1`: a received byte is waiting.
- The shift register works at the wire speed. Software or DMA only acts when a flag says so.

### 2. AHB/APB bridge

- The CPU and DMA are on the AHB side. SPI1 is on APB2 [1].
- An access through the bridge waits until the peripheral bus takes it.
- Hardware does this. Software only chooses the prescalers, within their limits (see [the prescaler resolution problem](Goal2_Point1_PrescalerResolution.md)).

### 3. DMA

- The SPI raises a request for each byte. The DMA moves it and then waits.
- The CPU acts twice per burst, not once per byte.
- DMA does not make the wire faster. The read still takes 120 µs.

### 4. Buffer or queue

- The producer writes at its own speed and the consumer reads at its own speed.
- This works only while the **average** consumer rate is higher than the producer rate.

## A buffer cannot fix a permanent difference

| Case at 1 kHz | Consumer can handle | Result with a queue of 8 |
| --- | --- | --- |
| 0.5 ms per sample | 2,000 samples/s | Queue empties again after a stall |
| 1.2 ms per sample | 833 samples/s | Grows by 167 samples/s; full after about 48 ms |

**Size of a queue for a temporary stall**

```
Q_min = ceil(longest_stall × sample_rate)
```

Example: a 5.2 ms stall at 1 kHz needs at least 6 places. The project's sketch uses 8.

A larger queue also means **older data**. A full queue of 8 at 1 kHz holds a sample that is 8 ms old.

## If the average rate is too high

Choose one:

- Produce less: lower the sample rate.
- Move less: read only the bytes you use.
- Process faster: shorter calculation, FPU, or a higher CPU clock.
- Accept the loss: drop by a stated policy and count it. See [Goal 5](understand-deeper-from-config-to-optimization.md#goal-5-stay-correct-under-overload-and-faults).

## References

1. STMicroelectronics, *RM0383 STM32F411xC/E Reference Manual*, §2 memory and bus architecture; §20 SPI. [PDF](https://www.st.com/resource/en/reference_manual/rm0383-stm32f411xce-advanced-armbased-32bit-mcus-stmicroelectronics.pdf)

---

**Back to:** [Goal 2: Configure for correct data flow](understand-deeper-from-config-to-optimization.md#goal-2-configure-for-correct-data-flow)

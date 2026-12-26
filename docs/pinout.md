# 腳位對照表

> 由 `scripts/pinout.py` 從 `docs/pins.csv` 產生，不要直接改這份檔案。
> 韌體真的照這張表設定腳位，這點核對過。**表和實際的電路板一不一樣，還沒有在實機上確認。**

## 馬達輸出

PX4 裡的名稱：PWM_MAIN 1 到 10；同一個計時器的輸出只能用同一種訊號

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PC6 | TIM8_CH1 | 輸出 1 | PR35612+Air+照片 |  |
| PC7 | TIM8_CH2 | 輸出 2 | PR35612+Air+照片 |  |
| PC8 | TIM8_CH3 | 輸出 3 | PR35612+Air+照片 |  |
| PD12 | TIM4_CH1 | 輸出 4 | PR35612+Air+照片 |  |
| PD13 | TIM4_CH2 | 輸出 5 | PR35612+Air+照片 |  |
| PD14 | TIM4_CH3 | 輸出 6 | PR35612+Air+照片 |  |
| PA0 | TIM5_CH1 | 輸出 7 | PR35612+Air+照片 |  |
| PA1 | TIM5_CH2 | 輸出 8 | PR35612+Air+照片 |  |
| PA2 | TIM5_CH3 | 輸出 9 | PR35612+Air+照片 |  |
| PA3 | TIM5_CH4 | 輸出 10 | PR35612+Air+照片 |  |

## 數傳

PX4 裡的名稱：TEL1，/dev/ttyS0

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PA9 | USART1_TX | 數傳 | PR35612+Air+照片 |  |
| PA10 | USART1_RX | 數傳 | PR35612+Air+照片 |  |

## GPS

PX4 裡的名稱：GPS1，/dev/ttyS1

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PD5 | USART2_TX | GPS | PR35612+Air+照片 |  |
| PD6 | USART2_RX | GPS | PR35612+Air+照片 |  |

## 遙控（ELRS、SBUS）

PX4 裡的名稱：RC，/dev/ttyS2

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PD8 | USART3_TX | 遙控 ELRS | PR35612+Air+照片 |  |
| PD9 | USART3_RX | 遙控 ELRS | PR35612+Air+照片 |  |

## 調參

PX4 裡的名稱：TEL2，/dev/ttyS3，預設沒有打開

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PB9 | UART4_TX | 調參 | PR35612+Air+照片 |  |
| PB8 | UART4_RX | 調參 | PR35612+Air+照片 |  |

## 圖傳

PX4 裡的名稱：TEL3，/dev/ttyS4，數位圖傳的字幕

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PC12 | UART5_TX | 圖傳 | PR35612+Air+照片 |  |
| PD2 | UART5_RX | 圖傳 | PR35612+Air+照片 |  |

## 外接 I2C

PX4 裡的名稱：I2C 1

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PB6 | I2C1_SCL | 外接羅盤、空速 | PR35612+Air+照片 |  |
| PB7 | I2C1_SDA | 外接羅盤、空速 | PR35612+Air+照片 |  |

## CAN

PX4 裡的名稱：UAVCAN，預設沒有打開

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PD0 | CAN1_RX | CAN | PR35612+Air |  |
| PD1 | CAN1_TX | CAN | PR35612+Air |  |
| PD3 | GPIO | CAN 收發器靜音 | PR35612+Air | 低電位 = 正常收發 |

## 電池

PX4 裡的名稱：BAT1、BAT2

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PC0 | ADC123_INP10 | 電池 1 電壓 | PR35612+Air |  |
| PC1 | ADC123_INP11 | 電池 1 電流 | PR35612+Air |  |
| PC4 | ADC12_INP4 | 電池 2 電壓 | PR35612+Air |  |
| PB0 | ADC12_INP9 | 電池 2 電流 | PR35612+Air | PR35612 的參數寫通道 34，晶片上沒有這個對應；Air 寫 9，和晶片一致 |

## IMU1 ICM-45686

PX4 裡的名稱：SPI 1，icm45686

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PA5 | SPI1_SCK | IMU1 | PR35612+Air |  |
| PA6 | SPI1_MISO | IMU1 | PR35612+Air |  |
| PA7 | SPI1_MOSI | IMU1 | PR35612+Air |  |
| PA4 | GPIO | IMU1 ICM-45686 CS | PR35612+Air |  |

## IMU2 BMI270

PX4 裡的名稱：SPI 4，bmi270

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PE12 | SPI4_SCK | IMU2 | PR35612+Air |  |
| PE13 | SPI4_MISO | IMU2 | PR35612+Air |  |
| PE14 | SPI4_MOSI | IMU2 | PR35612+Air |  |
| PE11 | GPIO | IMU2 BMI270 CS | PR35612+Air |  |

## 氣壓計 SPA06-003

PX4 裡的名稱：I2C 2，spa06

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PB10 | I2C2_SCL | 氣壓計 | PR35612+Air |  |
| PB11 | I2C2_SDA | 氣壓計 | PR35612+Air |  |

## 儲存晶片

PX4 裡的名稱：SPI 3，/dev/mmcsd0

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PB3 | SPI3_SCK | SD NAND | PR35612+Air |  |
| PB4 | SPI3_MISO | SD NAND | PR35612+Air |  |
| PB5 | SPI3_MOSI | SD NAND | PR35612+Air |  |
| PD7 | GPIO | SD NAND CS | PR35612+Air |  |

## 類比字幕晶片 AT7456E

PX4 裡的名稱：SPI 2，atxxxx

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PB13 | SPI2_SCK | OSD | PR35612+Air |  |
| PB14 | SPI2_MISO | OSD | PR35612+Air |  |
| PB15 | SPI2_MOSI | OSD | PR35612+Air |  |
| PB12 | GPIO | OSD AT7456E CS | PR35612+Air |  |

## 燈、蜂鳴器、相機切換

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PE2 | GPIO | 紅燈 | PR35612+Air | 低電位亮。極性由 ArduPilot 的預設值推論，Step 4 看燈確認 |
| PE3 | GPIO | 綠燈 | PR35612+Air | 低電位亮。極性由 ArduPilot 的預設值推論，Step 4 看燈確認 |
| PE4 | GPIO | 藍燈 | PR35612+Air | 低電位亮。極性由 ArduPilot 的預設值推論，Step 4 看燈確認 |
| PA15 | TIM2_CH1 | 蜂鳴器 | PR35612+Air+照片 |  |
| PD11 | GPIO | 相機 1/2 切換 | PR35612+Air |  |

## USB 和除錯

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PA11 | OTGFS_DM | USB D- | PR35612+Air |  |
| PA12 | OTGFS_DP | USB D+ | PR35612+Air |  |
| PA13 | SWDIO | 除錯介面 | STM32 固定腳位 | 開機預設就是除錯腳，韌體不可以碰 |
| PA14 | SWCLK | 除錯介面 | STM32 固定腳位 | 開機預設就是除錯腳，韌體不可以碰 |

## 板子上有，但這版韌體沒有用

| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |
|---|---|---|---|---|
| PC5 | ADC12_INP8 | 類比 RSSI | PR35612+Air+照片 | 這一版不做：ELRS 的訊號強度走 CRSF；PX4 只有舊的遙控驅動會讀這支腳 |
| PA8 | TIM1_CH1 | WS2812 燈帶 | PR35612+Air+照片 | 這一版不做，韌體不可以碰這支腳 |

資料來源：PR35612 是 ArduPilot 給 Air Pro 的定義（還沒合併），Air 是同系列的姊妹板，照片是外殼標示。

/****************************************************************************
 *
 *   Copyright (c) 2012-2026 PX4 Development Team. All rights reserved.
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions
 * are met:
 *
 * 1. Redistributions of source code must retain the above copyright
 *    notice, this list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright
 *    notice, this list of conditions and the following disclaimer in
 *    the documentation and/or other materials provided with the
 *    distribution.
 * 3. Neither the name PX4 nor the names of its contributors may be
 *    used to endorse or promote products derived from this software
 *    without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
 * "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
 * LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS
 * FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE
 * COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT,
 * INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING,
 * BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS
 * OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED
 * AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT
 * LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN
 * ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 *
 ****************************************************************************/

/**
 * @file board_config.h
 *
 * AeroEggTech AET-H743-AIR-PRO 的板級定義。
 *
 * 腳位的規格與來源在 repo 的 docs/pins.csv，編好之後由 scripts/check_pins.py 逐支核對。
 * 做到第幾步、這時該有哪些腳，也寫在那張表的 step 欄。
 * 還沒做到的周邊一支腳都不設定，維持晶片重置後的狀態（類比輸入，等於沒接）。
 */

#pragma once

#include <px4_platform_common/px4_config.h>
#include <nuttx/compiler.h>
#include <stdint.h>

#include <stm32_gpio.h>

/* LED：低電位點亮，所以初始值給高電位（熄滅）。 */
#define GPIO_nLED_RED      /* PE2 */ (GPIO_OUTPUT|GPIO_PUSHPULL|GPIO_SPEED_2MHz|GPIO_OUTPUT_SET|GPIO_PORTE|GPIO_PIN2)
#define GPIO_nLED_GREEN    /* PE3 */ (GPIO_OUTPUT|GPIO_PUSHPULL|GPIO_SPEED_2MHz|GPIO_OUTPUT_SET|GPIO_PORTE|GPIO_PIN3)
#define GPIO_nLED_BLUE     /* PE4 */ (GPIO_OUTPUT|GPIO_PUSHPULL|GPIO_SPEED_2MHz|GPIO_OUTPUT_SET|GPIO_PORTE|GPIO_PIN4)

#define BOARD_HAS_CONTROL_STATUS_LEDS  1
#define BOARD_ARMED_STATE_LED          LED_BLUE
/* 紅燈只留給開機錯誤（init.c）。故意不定義 BOARD_OVERLOAD_LED：定義了的話，
 * commander 只要 CPU 沒有過載就會一直把紅燈關掉，開機錯誤的紅燈閃一下就看不到了。 */

/* USB：這塊板子沒有把 USB 的 5V 接回 MCU，讀不到「線插上了沒」。
 * 一般板子在這裡定義 GPIO_OTGFS_VBUS；這裡故意不定義，改由 usb.c 固定回答「插著」。
 * 不借一支空腳假裝：那支腳在板子上到底有沒有接別的東西，沒有電路圖不能確定。 */

/* PX4 的微秒計時器。TIM8、TIM4、TIM5 留給馬達輸出，TIM2 給蜂鳴器，所以用 TIM3。
 * TIM3 在這塊板子上沒有接出任何腳。 */
#define HRT_TIMER          3
#define HRT_TIMER_CHANNEL  1

/* 馬達輸出。對應關係在 timer_config.cpp。 */
#define DIRECT_PWM_OUTPUT_CHANNELS  10
#define BOARD_NUM_IO_TIMERS         3  /* 用到幾個計時器。不寫的話，io_timers[] 的格子會不夠，編不過 */
#define BOARD_HAS_ON_RESET          1  /* 重開機前先把輸出拉低，見 init.c 的 board_on_reset() */

/* 蜂鳴器：PA15。平常當一般輸出、給低電位；要發聲時才交給 TIM2。 */
#define TONE_ALARM_TIMER       2
#define TONE_ALARM_CHANNEL     1
#define GPIO_TONE_ALARM_IDLE   /* PA15 */ (GPIO_OUTPUT|GPIO_PUSHPULL|GPIO_SPEED_2MHz|GPIO_OUTPUT_CLEAR|GPIO_PORTA|GPIO_PIN15)
#define GPIO_TONE_ALARM        GPIO_TIM2_CH1OUT_2

/* 參數存在 MCU 內部 flash 的最後一個 128 KB 區塊，不依賴板上的儲存晶片。
 * bootloader 也要知道這塊不能擦，見 hw_config.h 的 APP_RESERVATION_SIZE。 */
#define FLASH_BASED_PARAMS

/* 沒有序列埠主控台，開機訊息先存在記憶體，之後用 dmesg 看。 */
#define BOARD_ENABLE_CONSOLE_BUFFER

/* 電池量測。通道編號由晶片決定：PC0 就是 ADC1 的第 10 通道。 */
#define PX4_ADC_GPIO \
	/* PC0 */  GPIO_ADC123_INP10, \
	/* PC1 */  GPIO_ADC123_INP11, \
	/* PC4 */  GPIO_ADC12_INP4,   \
	/* PB0 */  GPIO_ADC12_INP9,   \
	/* PC5 */  GPIO_ADC12_INP8

#define ADC_BATTERY1_VOLTAGE_CHANNEL   10  /* PC0 */
#define ADC_BATTERY1_CURRENT_CHANNEL   11  /* PC1 */
#define ADC_BATTERY2_VOLTAGE_CHANNEL   4   /* PC4 */
#define ADC_BATTERY2_CURRENT_CHANNEL   9   /* PB0。PR #35612 的參數寫 34，但晶片上 PB0 是 9 */

/* 類比 RSSI。巨集名稱要剛好是這個：有些板子寫 ADC_RSSI_IN_CHANNEL，但 PX4 裡沒有人讀它。
 * ELRS 的訊號強度走遙控那條線，用不到這支腳；給有類比 RSSI 的接收機用。 */
#define ADC_RC_RSSI_CHANNEL            8   /* PC5 */

#define ADC_CHANNELS \
	((1 << ADC_BATTERY1_VOLTAGE_CHANNEL) | \
	 (1 << ADC_BATTERY1_CURRENT_CHANNEL) | \
	 (1 << ADC_BATTERY2_VOLTAGE_CHANNEL) | \
	 (1 << ADC_BATTERY2_CURRENT_CHANNEL) | \
	 (1 << ADC_RC_RSSI_CHANNEL))

/* 兩組電池。板子不會回報「這組有沒有接」，所以一律當成有效，由 PX4 看電壓判斷。
 * 換算後低於 5.6 V 就當成沒接（只插 USB 時，這支腳會讀到一點點殘餘電壓）。 */
#define BOARD_NUMBER_BRICKS            2
#define BOARD_ADC_BRICK1_VALID         (1)
#define BOARD_ADC_BRICK2_VALID         (1)
#define BOARD_ADC_OPEN_CIRCUIT_V       (5.6f)

/* PX4 解鎖前會檢查 5V 電源。這塊板子沒有把 5V 接回 MCU，量不到。
 * 很多板子用 CBRK_SUPPLY_CHK 關掉檢查，但 v1.18 的那個開關會連「低電壓警告和保護」一起關掉。
 * 所以改成固定回答「USB 插著」：PX4 只略過 5V 的電壓檢查，電池檢查照常。和 usb.c 的回答一致。 */
#define BOARD_ADC_USB_CONNECTED        (true)

/* 遙控接收機：USART3（/dev/ttyS2），收發兩條線都接出來了，所以可以把飛行資料傳回遙控器。 */
#define RC_SERIAL_PORT                      "/dev/ttyS2"
#define BOARD_SUPPORTS_RC_SERIAL_PORT_OUTPUT

/* CAN：收發兩支腳要由板子自己設定（board.h 的 GPIO_CAN1_RX、GPIO_CAN1_TX），PX4 的 CAN 驅動不會做。
 * 靜音腳接到收發器，低電位才會正常收發。 */
#define GPIO_CAN1_SILENT   /* PD3 */  (GPIO_OUTPUT|GPIO_PUSHPULL|GPIO_SPEED_2MHz|GPIO_OUTPUT_CLEAR|GPIO_PORTD|GPIO_PIN3)

/* 類比相機切換：低電位選相機 1。PX4 沒有對應的功能，要換就在主控台打 gpio write D11 1。 */
#define GPIO_CAMERA_SWITCH /* PD11 */ (GPIO_OUTPUT|GPIO_PUSHPULL|GPIO_SPEED_2MHz|GPIO_OUTPUT_CLEAR|GPIO_PORTD|GPIO_PIN11)

/* 開機最早期就要設定好的腳。 */
#define PX4_GPIO_INIT_LIST { \
		PX4_ADC_GPIO, \
		GPIO_TONE_ALARM_IDLE, \
		GPIO_CAN1_RX, \
		GPIO_CAN1_TX, \
		GPIO_CAN1_SILENT, \
		GPIO_CAMERA_SWITCH, \
	}

#define BOARD_DMA_ALLOC_POOL_SIZE  5120

__BEGIN_DECLS

#ifndef __ASSEMBLY__

extern void stm32_spiinitialize(void);
extern void stm32_usbinitialize(void);
extern void board_peripheral_reset(int ms);

#include <px4_platform_common/board_common.h>

#endif /* __ASSEMBLY__ */

__END_DECLS

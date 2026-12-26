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
 * 目前是 Step 3 的最小韌體：USB、LED、參數。其他周邊的腳一支都還沒有設定，
 * 沒設定的腳維持晶片重置後的狀態（類比輸入，等於沒接）。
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

/* 參數存在 MCU 內部 flash 的最後一個 128 KB 區塊，不依賴板上的儲存晶片。
 * bootloader 也要知道這塊不能擦，見 hw_config.h 的 APP_RESERVATION_SIZE。 */
#define FLASH_BASED_PARAMS

/* 沒有序列埠主控台，開機訊息先存在記憶體，之後用 dmesg 看。 */
#define BOARD_ENABLE_CONSOLE_BUFFER

#define BOARD_DMA_ALLOC_POOL_SIZE  5120

__BEGIN_DECLS

#ifndef __ASSEMBLY__

extern void stm32_usbinitialize(void);
extern void board_peripheral_reset(int ms);

#include <px4_platform_common/board_common.h>

#endif /* __ASSEMBLY__ */

__END_DECLS

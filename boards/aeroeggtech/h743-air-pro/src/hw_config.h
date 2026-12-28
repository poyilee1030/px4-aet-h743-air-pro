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
 * @file hw_config.h
 *
 * 只給 bootloader 用的設定。這些名稱由 PX4 的 platforms/nuttx/src/bootloader 規定。
 */

#pragma once

/* 可以用來更新韌體的介面，PX4 用位元表示。這塊板子只用 USB。 */
#define USB0_DEV       0x01
#define SERIAL0_DEV    0x02
#define SERIAL1_DEV    0x04

#define APP_LOAD_ADDRESS               0x08020000      /* 第一個 128 KB 區塊是 bootloader 自己 */
#define BOOTLOADER_DELAY               5000            /* 開機後等幾毫秒，沒有人要更新就跳去執行韌體 */
#define INTERFACE_USB                  1
#define INTERFACE_USB_CONFIG           "/dev/ttyACM0"
#define INTERFACE_USART                0

/* 沒有 USB 供電偵測腳。不定義 BOARD_VBUS，bootloader 就每次開機都等滿 BOOTLOADER_DELAY。
 *
 * 一定要關掉偵測：PX4 的 bootloader 在這裡只取了腳位設定裡的上下拉欄位，port 和 pin 都變成 0，
 * 結果是去設定 PA0。PA0 在這塊板子上是第 7 路輸出。 */
#define BOARD_USB_VBUS_SENSE_DISABLED  1
/* 離開 bootloader 時 PX4 仍會無條件把這支腳設成輸入，所以必須給一個值。
 * 給 PA11（USB D-）：它本來就要在這時放開，不會動到別的東西。 */
#define GPIO_OTGFS_VBUS                (GPIO_INPUT|GPIO_FLOAT|GPIO_PORTA|GPIO_PIN11)

#define BOARD_TYPE                     2508            /* 要和 firmware.prototype 的 board_id 相同 */
#define _FLASH_KBYTES                  (*(uint32_t *)0x1FF1E880)
#define BOARD_FLASH_SECTORS            (14)            /* 可以擦寫的是第 1 到 14 塊，第 15 塊是參數 */
#define BOARD_FLASH_SIZE               (_FLASH_KBYTES * 1024)
#define APP_RESERVATION_SIZE           (128 * 1024)    /* 結尾留給參數 */
#define BOARD_FIRST_FLASH_SECTOR_TO_ERASE  1

/* PX4 v1.17 的 bootloader 沒有這個值就編不過。它原本用來在韌體裡找「開機多等幾秒」的標記，
 * 我們的韌體沒有放標記，所以找不到，照 BOOTLOADER_DELAY 等。0x1a0 是 PX4 其他 H743 板子的值。 */
#define BOOT_DELAY_ADDRESS             0x000001a0

#define OSC_FREQ                       8

#define BOARD_PIN_LED_ACTIVITY         GPIO_nLED_BLUE
#define BOARD_PIN_LED_BOOTLOADER       GPIO_nLED_GREEN
#define BOARD_LED_ON                   0
#define BOARD_LED_OFF                  1

#define SERIAL_BREAK_DETECT_DISABLED   1

#define ARCH_SN_MAX_LENGTH             12
#define USB_DATA_ALIGN
#define BOOT_DEVICES_SELECTION         USB0_DEV
#define BOOT_DEVICES_FILTER_ONUSB      USB0_DEV

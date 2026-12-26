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
 * @file init.c
 *
 * 開機初期的板級程式。兩個進入點都由 NuttX 呼叫：
 *   stm32_boardinitialize()  記憶體剛設好、還沒有任何驅動
 *   board_app_initialize()   系統起來之後、開機腳本 rcS 執行之前
 */

#include "board_config.h"

#include <syslog.h>

#include <nuttx/config.h>
#include <nuttx/board.h>
#include <nuttx/mmcsd.h>
#include <nuttx/spi/spi.h>
#include <arch/board/board.h>
#include "arm_internal.h"
#include "stm32_spi.h"

#include <drivers/drv_hrt.h>
#include <drivers/drv_board_led.h>
#include <drivers/drv_pwm_output.h>
#include <px4_arch/io_timer.h>
#include <px4_platform_common/init.h>
#include <systemlib/px4_macros.h>
#include <px4_platform/board_dma_alloc.h>
#include <px4_platform/gpio.h>

#include <parameters/flashparams/flashfs.h>

__BEGIN_DECLS
extern void led_init(void);
extern void led_on(int led);
extern void led_off(int led);
__END_DECLS

/* PX4 想讓外接周邊斷電再上電時呼叫。這塊板子沒有可以控制的電源開關。 */
__EXPORT void board_peripheral_reset(int ms)
{
	UNUSED(ms);
}

/* 把 10 路輸出都設成一般輸出、低電位，電調才不會收到像油門的訊號。
 * 開機最早期呼叫一次（status 為負）；重開機之前 PX4 會再呼叫一次，這時多等 100 毫秒，讓電調看到訊號停了。 */
__EXPORT void board_on_reset(int status)
{
	for (int i = 0; i < DIRECT_PWM_OUTPUT_CHANNELS; ++i) {
		px4_arch_configgpio(io_timer_channel_get_gpio_output(i));
	}

	if (status >= 0) {
		up_mdelay(100);
	}
}

__EXPORT void stm32_boardinitialize(void)
{
	/* 第一件事：馬達輸出拉低。 */
	board_on_reset(-1);

	board_autoled_initialize();

	const uint32_t gpio[] = PX4_GPIO_INIT_LIST;
	px4_gpio_init(gpio, arraySize(gpio));

	stm32_usbinitialize();
}

__EXPORT int board_app_initialize(uintptr_t arg)
{
	/* 先啟動微秒計時器，後面的程式都靠它。 */
	px4_platform_init();

	/* 把 SPI 的 CS 全部設成高電位，晶片才不會搶著說話。 */
	stm32_spiinitialize();

	if (board_dma_alloc_init() < 0) {
		syslog(LOG_ERR, "[boot] DMA alloc FAILED\n");
	}

	drv_led_start();
	led_off(LED_RED);
	led_off(LED_GREEN);
	led_off(LED_BLUE);

	/* 上次如果是當機重開，把記下來的當機資訊準備好給 hardfault_log 讀。 */
	if (board_hardfault_init(2, true) != 0) {
		led_on(LED_RED);
	}

	/* 參數區：第 15 塊，0x081E0000 起 128 KB。內容看不懂時 flashfs 會自己清成空的。 */
	static sector_descriptor_t params_sector_map[] = {
		{15, 128 * 1024, 0x081E0000},
		{0, 0, 0},
	};

	int result = parameter_flashfs_init(params_sector_map, NULL, 0);

	if (result != OK) {
		syslog(LOG_ERR, "[boot] FAILED to init params in FLASH %d\n", result);
		led_on(LED_RED);
	}

	/* 板上的儲存晶片（SD NAND，當成 SD 卡用），接在 SPI3。
	 * 晶片沒有回應時這裡照樣回傳 OK，只是之後掛載會失敗，由開機腳本改用不靠儲存的設定。
	 * 所以儲存壞了只會讓開機慢幾秒，不會擋住開機。 */
	struct spi_dev_s *spi = stm32_spibus_initialize(CONFIG_NSH_MMCSDSPIPORTNO);

	if (spi == NULL || mmcsd_spislotinitialize(CONFIG_NSH_MMCSDMINOR, CONFIG_NSH_MMCSDSLOTNO, spi) != OK) {
		syslog(LOG_ERR, "[boot] FAILED to set up storage on SPI%d\n", CONFIG_NSH_MMCSDSPIPORTNO);
		led_on(LED_RED);
	}

	px4_platform_configure();

	return OK;
}

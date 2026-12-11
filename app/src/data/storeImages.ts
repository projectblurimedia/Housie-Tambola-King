// Ready-made pictures of the premium Snakes & Ladders boards for the Store (scripts/make-premium-catalog.cjs
// draws them from the app's own board on a PC), so the phone never draws boards in the Store.
/* eslint-disable @typescript-eslint/no-require-imports */
export const SNAKES_STORE_IMAGES: Record<number, number> = {
  9: require('../../assets/store/snakes_9.jpg'),
  10: require('../../assets/store/snakes_10.jpg'),
  11: require('../../assets/store/snakes_11.jpg'),
  12: require('../../assets/store/snakes_12.jpg'),
  13: require('../../assets/store/snakes_13.jpg'),
  14: require('../../assets/store/snakes_14.jpg'),
  15: require('../../assets/store/snakes_15.jpg'),
  16: require('../../assets/store/snakes_16.jpg'),
  17: require('../../assets/store/snakes_17.jpg'),
  18: require('../../assets/store/snakes_18.jpg'),
  19: require('../../assets/store/snakes_19.jpg'),
};

/** Theme-pack boards as pictures (pack index 0–13): the pack preview shows these instead of drawing four boards. */
export const PACK_BOARD_IMAGES: { snakes: number; chamma: number; biz: number; draw: number }[] = [
  { snakes: require('../../assets/store/pack_snakes_0.jpg'), chamma: require('../../assets/store/pack_chamma_0.jpg'), biz: require('../../assets/store/pack_biz_0.jpg'), draw: require('../../assets/store/pack_draw_0.jpg') },
  { snakes: require('../../assets/store/pack_snakes_1.jpg'), chamma: require('../../assets/store/pack_chamma_1.jpg'), biz: require('../../assets/store/pack_biz_1.jpg'), draw: require('../../assets/store/pack_draw_1.jpg') },
  { snakes: require('../../assets/store/pack_snakes_2.jpg'), chamma: require('../../assets/store/pack_chamma_2.jpg'), biz: require('../../assets/store/pack_biz_2.jpg'), draw: require('../../assets/store/pack_draw_2.jpg') },
  { snakes: require('../../assets/store/pack_snakes_3.jpg'), chamma: require('../../assets/store/pack_chamma_3.jpg'), biz: require('../../assets/store/pack_biz_3.jpg'), draw: require('../../assets/store/pack_draw_3.jpg') },
  { snakes: require('../../assets/store/pack_snakes_4.jpg'), chamma: require('../../assets/store/pack_chamma_4.jpg'), biz: require('../../assets/store/pack_biz_4.jpg'), draw: require('../../assets/store/pack_draw_4.jpg') },
  { snakes: require('../../assets/store/pack_snakes_5.jpg'), chamma: require('../../assets/store/pack_chamma_5.jpg'), biz: require('../../assets/store/pack_biz_5.jpg'), draw: require('../../assets/store/pack_draw_5.jpg') },
  { snakes: require('../../assets/store/pack_snakes_6.jpg'), chamma: require('../../assets/store/pack_chamma_6.jpg'), biz: require('../../assets/store/pack_biz_6.jpg'), draw: require('../../assets/store/pack_draw_6.jpg') },
  { snakes: require('../../assets/store/pack_snakes_7.jpg'), chamma: require('../../assets/store/pack_chamma_7.jpg'), biz: require('../../assets/store/pack_biz_7.jpg'), draw: require('../../assets/store/pack_draw_7.jpg') },
  { snakes: require('../../assets/store/pack_snakes_8.jpg'), chamma: require('../../assets/store/pack_chamma_8.jpg'), biz: require('../../assets/store/pack_biz_8.jpg'), draw: require('../../assets/store/pack_draw_8.jpg') },
  { snakes: require('../../assets/store/pack_snakes_9.jpg'), chamma: require('../../assets/store/pack_chamma_9.jpg'), biz: require('../../assets/store/pack_biz_9.jpg'), draw: require('../../assets/store/pack_draw_9.jpg') },
  { snakes: require('../../assets/store/pack_snakes_10.jpg'), chamma: require('../../assets/store/pack_chamma_10.jpg'), biz: require('../../assets/store/pack_biz_10.jpg'), draw: require('../../assets/store/pack_draw_10.jpg') },
  { snakes: require('../../assets/store/pack_snakes_11.jpg'), chamma: require('../../assets/store/pack_chamma_11.jpg'), biz: require('../../assets/store/pack_biz_11.jpg'), draw: require('../../assets/store/pack_draw_11.jpg') },
  { snakes: require('../../assets/store/pack_snakes_12.jpg'), chamma: require('../../assets/store/pack_chamma_12.jpg'), biz: require('../../assets/store/pack_biz_12.jpg'), draw: require('../../assets/store/pack_draw_12.jpg') },
  { snakes: require('../../assets/store/pack_snakes_13.jpg'), chamma: require('../../assets/store/pack_chamma_13.jpg'), biz: require('../../assets/store/pack_biz_13.jpg'), draw: require('../../assets/store/pack_draw_13.jpg') },
];

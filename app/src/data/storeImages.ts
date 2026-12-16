// Ready-made pictures of the theme packs' Business / Draw & Guess boards for the Store
// (scripts/make-premium-catalog.cjs draws them on a PC), so the phone never draws them in the Store.
/* eslint-disable @typescript-eslint/no-require-imports */

/** Theme-pack boards as pictures (pack index 0–13): the pack preview shows these instead of drawing four boards. */
export const PACK_BOARD_IMAGES: { biz: number; draw: number }[] = [
  { biz: require('../../assets/store/pack_biz_0.jpg'), draw: require('../../assets/store/pack_draw_0.jpg') },
  { biz: require('../../assets/store/pack_biz_1.jpg'), draw: require('../../assets/store/pack_draw_1.jpg') },
  { biz: require('../../assets/store/pack_biz_2.jpg'), draw: require('../../assets/store/pack_draw_2.jpg') },
  { biz: require('../../assets/store/pack_biz_3.jpg'), draw: require('../../assets/store/pack_draw_3.jpg') },
  { biz: require('../../assets/store/pack_biz_4.jpg'), draw: require('../../assets/store/pack_draw_4.jpg') },
  { biz: require('../../assets/store/pack_biz_5.jpg'), draw: require('../../assets/store/pack_draw_5.jpg') },
  { biz: require('../../assets/store/pack_biz_6.jpg'), draw: require('../../assets/store/pack_draw_6.jpg') },
  { biz: require('../../assets/store/pack_biz_7.jpg'), draw: require('../../assets/store/pack_draw_7.jpg') },
  { biz: require('../../assets/store/pack_biz_8.jpg'), draw: require('../../assets/store/pack_draw_8.jpg') },
  { biz: require('../../assets/store/pack_biz_9.jpg'), draw: require('../../assets/store/pack_draw_9.jpg') },
  { biz: require('../../assets/store/pack_biz_10.jpg'), draw: require('../../assets/store/pack_draw_10.jpg') },
  { biz: require('../../assets/store/pack_biz_11.jpg'), draw: require('../../assets/store/pack_draw_11.jpg') },
  { biz: require('../../assets/store/pack_biz_12.jpg'), draw: require('../../assets/store/pack_draw_12.jpg') },
  { biz: require('../../assets/store/pack_biz_13.jpg'), draw: require('../../assets/store/pack_draw_13.jpg') },
];

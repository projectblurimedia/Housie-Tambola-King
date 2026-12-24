/* eslint-disable */
// The approved Home Run coins and dice of each ultra pack, rendered from the approved design scripts
// (scratchpad match/pieces.cjs). Coins: one picture per seat colour (look.pawns order), its side = COIN_BOX
// cells, centred on the square. Dice: faces 1–6, the picture side = DIE_BOX × the face size (shadow included).
export const ULTRA_COINS: number[][] = [
  [require('../../assets/ultra/u0_coin0.png'), require('../../assets/ultra/u0_coin1.png'), require('../../assets/ultra/u0_coin2.png'), require('../../assets/ultra/u0_coin3.png')],
  [require('../../assets/ultra/u1_coin0.png'), require('../../assets/ultra/u1_coin1.png'), require('../../assets/ultra/u1_coin2.png'), require('../../assets/ultra/u1_coin3.png')],
  [require('../../assets/ultra/u2_coin0.png'), require('../../assets/ultra/u2_coin1.png'), require('../../assets/ultra/u2_coin2.png'), require('../../assets/ultra/u2_coin3.png')],
  [require('../../assets/ultra/u3_coin0.png'), require('../../assets/ultra/u3_coin1.png'), require('../../assets/ultra/u3_coin2.png'), require('../../assets/ultra/u3_coin3.png')],
  [require('../../assets/ultra/u4_coin0.png'), require('../../assets/ultra/u4_coin1.png'), require('../../assets/ultra/u4_coin2.png'), require('../../assets/ultra/u4_coin3.png')],
  [require('../../assets/ultra/u5_coin0.png'), require('../../assets/ultra/u5_coin1.png'), require('../../assets/ultra/u5_coin2.png'), require('../../assets/ultra/u5_coin3.png')],
  [require('../../assets/ultra/u6_coin0.png'), require('../../assets/ultra/u6_coin1.png'), require('../../assets/ultra/u6_coin2.png'), require('../../assets/ultra/u6_coin3.png')],
  [require('../../assets/ultra/u7_coin0.png'), require('../../assets/ultra/u7_coin1.png'), require('../../assets/ultra/u7_coin2.png'), require('../../assets/ultra/u7_coin3.png')],
  [require('../../assets/ultra/u8_coin0.png'), require('../../assets/ultra/u8_coin1.png'), require('../../assets/ultra/u8_coin2.png'), require('../../assets/ultra/u8_coin3.png')],
  [require('../../assets/ultra/u9_coin0.png'), require('../../assets/ultra/u9_coin1.png'), require('../../assets/ultra/u9_coin2.png'), require('../../assets/ultra/u9_coin3.png')],
  [require('../../assets/ultra/u10_coin0.png'), require('../../assets/ultra/u10_coin1.png'), require('../../assets/ultra/u10_coin2.png'), require('../../assets/ultra/u10_coin3.png')],
  [require('../../assets/ultra/u11_coin0.png'), require('../../assets/ultra/u11_coin1.png'), require('../../assets/ultra/u11_coin2.png'), require('../../assets/ultra/u11_coin3.png')],
  [require('../../assets/ultra/u12_coin0.png'), require('../../assets/ultra/u12_coin1.png'), require('../../assets/ultra/u12_coin2.png'), require('../../assets/ultra/u12_coin3.png')],
  [require('../../assets/ultra/u13_coin0.png'), require('../../assets/ultra/u13_coin1.png'), require('../../assets/ultra/u13_coin2.png'), require('../../assets/ultra/u13_coin3.png')],
  [require('../../assets/ultra/u14_coin0.png'), require('../../assets/ultra/u14_coin1.png'), require('../../assets/ultra/u14_coin2.png'), require('../../assets/ultra/u14_coin3.png')],
];
export const ULTRA_COIN_BOX: number[] = [1.178, 1.346, 1.342, 0.896, 1.456, 1.177, 0.968, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3];
export const ULTRA_DICE: number[][] = [
  [require('../../assets/ultra/u0_die1.png'), require('../../assets/ultra/u0_die2.png'), require('../../assets/ultra/u0_die3.png'), require('../../assets/ultra/u0_die4.png'), require('../../assets/ultra/u0_die5.png'), require('../../assets/ultra/u0_die6.png')],
  [require('../../assets/ultra/u1_die1.png'), require('../../assets/ultra/u1_die2.png'), require('../../assets/ultra/u1_die3.png'), require('../../assets/ultra/u1_die4.png'), require('../../assets/ultra/u1_die5.png'), require('../../assets/ultra/u1_die6.png')],
  [require('../../assets/ultra/u2_die1.png'), require('../../assets/ultra/u2_die2.png'), require('../../assets/ultra/u2_die3.png'), require('../../assets/ultra/u2_die4.png'), require('../../assets/ultra/u2_die5.png'), require('../../assets/ultra/u2_die6.png')],
  [require('../../assets/ultra/u3_die1.png'), require('../../assets/ultra/u3_die2.png'), require('../../assets/ultra/u3_die3.png'), require('../../assets/ultra/u3_die4.png'), require('../../assets/ultra/u3_die5.png'), require('../../assets/ultra/u3_die6.png')],
  [require('../../assets/ultra/u4_die1.png'), require('../../assets/ultra/u4_die2.png'), require('../../assets/ultra/u4_die3.png'), require('../../assets/ultra/u4_die4.png'), require('../../assets/ultra/u4_die5.png'), require('../../assets/ultra/u4_die6.png')],
  [require('../../assets/ultra/u5_die1.png'), require('../../assets/ultra/u5_die2.png'), require('../../assets/ultra/u5_die3.png'), require('../../assets/ultra/u5_die4.png'), require('../../assets/ultra/u5_die5.png'), require('../../assets/ultra/u5_die6.png')],
  [require('../../assets/ultra/u6_die1.png'), require('../../assets/ultra/u6_die2.png'), require('../../assets/ultra/u6_die3.png'), require('../../assets/ultra/u6_die4.png'), require('../../assets/ultra/u6_die5.png'), require('../../assets/ultra/u6_die6.png')],
  [require('../../assets/ultra/u7_die1.png'), require('../../assets/ultra/u7_die2.png'), require('../../assets/ultra/u7_die3.png'), require('../../assets/ultra/u7_die4.png'), require('../../assets/ultra/u7_die5.png'), require('../../assets/ultra/u7_die6.png')],
  [require('../../assets/ultra/u8_die1.png'), require('../../assets/ultra/u8_die2.png'), require('../../assets/ultra/u8_die3.png'), require('../../assets/ultra/u8_die4.png'), require('../../assets/ultra/u8_die5.png'), require('../../assets/ultra/u8_die6.png')],
  [require('../../assets/ultra/u9_die1.png'), require('../../assets/ultra/u9_die2.png'), require('../../assets/ultra/u9_die3.png'), require('../../assets/ultra/u9_die4.png'), require('../../assets/ultra/u9_die5.png'), require('../../assets/ultra/u9_die6.png')],
  [require('../../assets/ultra/u10_die1.png'), require('../../assets/ultra/u10_die2.png'), require('../../assets/ultra/u10_die3.png'), require('../../assets/ultra/u10_die4.png'), require('../../assets/ultra/u10_die5.png'), require('../../assets/ultra/u10_die6.png')],
  [require('../../assets/ultra/u11_die1.png'), require('../../assets/ultra/u11_die2.png'), require('../../assets/ultra/u11_die3.png'), require('../../assets/ultra/u11_die4.png'), require('../../assets/ultra/u11_die5.png'), require('../../assets/ultra/u11_die6.png')],
  [require('../../assets/ultra/u12_die1.png'), require('../../assets/ultra/u12_die2.png'), require('../../assets/ultra/u12_die3.png'), require('../../assets/ultra/u12_die4.png'), require('../../assets/ultra/u12_die5.png'), require('../../assets/ultra/u12_die6.png')],
  [require('../../assets/ultra/u13_die1.png'), require('../../assets/ultra/u13_die2.png'), require('../../assets/ultra/u13_die3.png'), require('../../assets/ultra/u13_die4.png'), require('../../assets/ultra/u13_die5.png'), require('../../assets/ultra/u13_die6.png')],
  [require('../../assets/ultra/u14_die1.png'), require('../../assets/ultra/u14_die2.png'), require('../../assets/ultra/u14_die3.png'), require('../../assets/ultra/u14_die4.png'), require('../../assets/ultra/u14_die5.png'), require('../../assets/ultra/u14_die6.png')],
];
export const DIE_BOX = 1.6;

/**
 * Ultra Housie tickets, cell by cell, exactly as the approved ticket drawings (docs/premium/packs/pk0X/05):
 * for every number 1–90 its struck look (the pack symbol with the number on it) and its plain look,
 * cut from the approved design script (scratchpad tk/bake.cjs) into one sheet per look (10 × 9 cells,
 * number n at column (n−1) % 10, row ⌊(n−1) / 10⌋), plus the empty-square mark.
 * cols / rows = the approved cell centres in ticket-picture units (ULTRA_ART.grid W × H);
 * sC / nC / eC = the side of one sheet cell in the same units, centred on the cell centre.
 */
export interface UltraTicketCells { struck: number; plain: number; empty: number; sC: number; nC: number; eC: number; cols: number[]; rows: number[] }

/* eslint-disable @typescript-eslint/no-require-imports */
export const ULTRA_TICKET_CELLS: UltraTicketCells[] = [
  { struck: require('../../assets/ultra/u0_tks.png'), plain: require('../../assets/ultra/u0_tkn.png'), empty: require('../../assets/ultra/u0_tke.png'), sC: 60, nC: 60, eC: 56, cols: [60,116,172,228,284,340,396,452,508], rows: [60,116,172] },
  { struck: require('../../assets/ultra/u1_tks.png'), plain: require('../../assets/ultra/u1_tkn.png'), empty: require('../../assets/ultra/u1_tke.png'), sC: 60, nC: 60, eC: 56, cols: [57,113,169,225,281,337,393,449,505], rows: [62,118,174] },
  { struck: require('../../assets/ultra/u2_tks.png'), plain: require('../../assets/ultra/u2_tkn.png'), empty: require('../../assets/ultra/u2_tke.png'), sC: 60, nC: 60, eC: 56, cols: [61.5,117.5,173.5,229.5,285.5,341.5,397.5,453.5,509.5], rows: [70.4,126.4,182.4] },
  { struck: require('../../assets/ultra/u3_tks.png'), plain: require('../../assets/ultra/u3_tkn.png'), empty: require('../../assets/ultra/u3_tke.png'), sC: 78, nC: 60, eC: 56, cols: [61.5,117.5,173.5,229.5,285.5,341.5,397.5,453.5,509.5], rows: [85.1,141.1,197.1] },
  { struck: require('../../assets/ultra/u4_tks.png'), plain: require('../../assets/ultra/u4_tkn.png'), empty: require('../../assets/ultra/u4_tke.png'), sC: 68, nC: 60, eC: 56, cols: [61.5,117.5,173.5,229.5,285.5,341.5,397.5,453.5,509.5], rows: [70.3,126.3,182.3] },
  { struck: require('../../assets/ultra/u5_tks.png'), plain: require('../../assets/ultra/u5_tkn.png'), empty: require('../../assets/ultra/u5_tke.png'), sC: 60, nC: 60, eC: 56, cols: [61.5,117.5,173.5,229.5,285.5,341.5,397.5,453.5,509.5], rows: [69.4,125.4,181.4] },
  { struck: require('../../assets/ultra/u6_tks.png'), plain: require('../../assets/ultra/u6_tkn.png'), empty: require('../../assets/ultra/u6_tke.png'), sC: 60, nC: 60, eC: 56, cols: [65.5,121.5,177.5,233.5,289.5,345.5,401.5,457.5,513.5], rows: [70.9,126.9,182.9] },
  { struck: require('../../assets/ultra/u7_tks.png'), plain: require('../../assets/ultra/u7_tkn.png'), empty: require('../../assets/ultra/u7_tke.png'), sC: 60, nC: 60, eC: 56, cols: [65.5,121.5,177.5,233.5,289.5,345.5,401.5,457.5,513.5], rows: [72.3,128.3,184.3] },
];

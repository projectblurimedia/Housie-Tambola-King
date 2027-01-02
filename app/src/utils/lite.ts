import * as Device from 'expo-device';

/** Phones with little memory or an old chip get lighter animations (fewer pieces, same look and timing). */
export const LITE_PHONE: boolean = (() => {
  try {
    const mem = Device.totalMemory ?? 0;
    const year = Device.deviceYearClass ?? 2020;
    return (mem > 0 && mem < 4.2e9) || year < 2018;
  } catch {
    return false;
  }
})();

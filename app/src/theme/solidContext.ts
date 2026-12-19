import { createContext } from 'react';

/**
 * True inside a pop-up (any react-native Modal, see utils/solidModals): pages use see-through glass
 * cards over the page scene, but a pop-up panel over the dimmed page must stay solid to be readable.
 */
export const SolidSurfaceContext = createContext(false);

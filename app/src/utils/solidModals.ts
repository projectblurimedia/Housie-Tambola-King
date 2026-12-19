/* eslint-disable @typescript-eslint/no-var-requires */
import React from 'react';
import { SolidSurfaceContext } from '@/theme/solidContext';

/**
 * Every react-native Modal gives its content solid card colours (useThemeColors reads the context), so
 * pop-ups stay readable while page cards are frosted glass. Swapped once here, before any screen loads.
 */
const ReactNative = require('react-native');
try {
  const Original = ReactNative.Modal as React.ComponentType<any>;
  const Wrapped = React.forwardRef((props: any, ref) =>
    React.createElement(Original, { ...props, ref }, React.createElement(SolidSurfaceContext.Provider, { value: true }, props.children)),
  );
  for (const key of Object.keys(Original)) if (!(key in Wrapped)) (Wrapped as any)[key] = (Original as any)[key];
  Wrapped.displayName = 'Modal';
  Object.defineProperty(ReactNative, 'Modal', { configurable: true, enumerable: true, get: () => Wrapped });
} catch {
  // Keep the original Modal (pop-ups then use the glass colours too).
}

// First: caps very large phone font sizes before any screen imports Text (see the file).
import './src/utils/fontScaleCap';
// Pop-ups keep solid card colours while page cards are glass (see the file).
import './src/utils/solidModals';
import { registerRootComponent } from 'expo';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

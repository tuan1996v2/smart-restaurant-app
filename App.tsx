import * as React from 'react';

import AppProvider from './src/components/portals/AppProvider';
import { IS_DEV } from './src/env';
import { RequestsInspector } from './src/libs/requests-inspector';
import AppNavigation from './src/navigation/AppNavigation';
import { useOverlayVisibility } from './src/store/useDevOverlayStore';

const AppContent = React.memo(() => (
  <AppProvider>
    <AppNavigation />
  </AppProvider>
));

export default function App() {
  const showNetworkButton = useOverlayVisibility('networkButton');

  return (
    <RequestsInspector
      enabled={__DEV__ || IS_DEV}
      showFloatingButton={showNetworkButton}
      interceptGlobalNetwork={__DEV__ || IS_DEV}>
      <AppContent />
    </RequestsInspector>
  );
}

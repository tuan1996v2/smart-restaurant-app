import { Platform } from 'react-native';
import Reactotron from 'reactotron-react-native';
import { getOrCreateDeviceIdentity } from './src/utils/deviceIdentity';

const resolveReactotronDeviceName = (): string => {
  try {
    const { deviceName } = getOrCreateDeviceIdentity();
    if (Platform.OS === 'ios') {
      const osLabel = Platform.isPad ? 'iPadOS' : 'iOS';
      return `${deviceName} (${osLabel} ${Platform.Version})`;
    }
    const androidConstants = Platform.constants as { Model?: string } | undefined;
    const androidModel = androidConstants?.Model;
    return androidModel
      ? `${deviceName} (${androidModel})`
      : `${deviceName} (Android ${Platform.Version})`;
  } catch {
    return Platform.OS === 'ios' ? (Platform.isPad ? 'iPad' : 'iPhone') : 'Android';
  }
};

// Không set cứng host để Reactotron tự động nhận:
// - Simulator / Android USB (adb reverse 9090): localhost:9090
// - Máy thật qua Wi-Fi: <IP-Mac>:9090
const reactotron = Reactotron.configure({
  name: resolveReactotronDeviceName(),
})
  .useReactNative({
    networking: {
      ignoreUrls: /symbolicate|localhost:\d+\/logs|logging|__.*__/,
    },
    asyncStorage: false,
  })
  .connect();

export default reactotron;

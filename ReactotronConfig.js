import Reactotron from 'reactotron-react-native';

// Không set cứng host để Reactotron tự động nhận:
// - Simulator / Android USB (adb reverse 9090): localhost:9090
// - Máy thật qua Wi-Fi: <IP-Mac>:9090
const reactotron = Reactotron.configure({
  name: 'Tuấn Core',
})
  .useReactNative({
    networking: {
      ignoreUrls: /symbolicate|localhost:\d+\/logs|logging|__.*__/,
    },
    asyncStorage: false,
  })
  .connect();

export default reactotron;

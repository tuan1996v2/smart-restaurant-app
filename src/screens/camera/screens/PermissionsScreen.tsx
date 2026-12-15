import NavigationService from '@/navigation/NavigationService';
import type React from 'react';
import { useEffect } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { s, vs, fs } from '@/theme/Responsive';

export function PermissionsScreen(): React.ReactElement {
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [, requestMicrophonePermission] = useMicrophonePermissions();

  useEffect(() => {
    if (cameraPermission?.granted) {
      NavigationService.navigate('CameraScreen');
    }
  }, [cameraPermission?.granted]);

  return (
    <View style={styles.textContainer}>
      <Text style={styles.text}>No Camera Permission!</Text>
      <Button
        title="Grant"
        onPress={async () => {
          await requestCameraPermission();
          await requestMicrophonePermission();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  textContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: s(20),
  },
  text: {
    color: 'white',
    fontSize: fs(18),
    marginBottom: vs(20),
    textAlign: 'center',
  },
});

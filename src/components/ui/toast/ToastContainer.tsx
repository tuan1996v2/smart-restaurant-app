import React, { memo, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Message, { MessageRef } from './Message';
import { vs } from '@/theme/Responsive';
import { toastManager, ToastItem } from './ToastManager';
import { chatToastManager, ToastPayload } from './ChatToastManager';

const ToastContainer = memo(() => {
  const { top, bottom } = useSafeAreaInsets();
  const topRef = useRef<MessageRef>(null);
  const bottomRef = useRef<MessageRef>(null);

  useEffect(() => {
    const handleShow = (item: ToastItem & { duration: number }) => {
      if (item.positionDown) {
        bottomRef.current?.animate(item, true);
      } else {
        topRef.current?.animate(item, true);
      }
    };

    const handleClear = () => {
      topRef.current?.clear();
      bottomRef.current?.clear();
    };

    const handleChatShow = (item: ToastPayload) => {
      if (item.positionDown) {
        bottomRef.current?.animate(item, false);
      } else {
        topRef.current?.animate(item, false);
      }
    };

    toastManager.addListener(handleShow);
    toastManager.addClearListener(handleClear);
    chatToastManager.addListener(handleChatShow);
    return () => {
      toastManager.removeListener(handleShow);
      toastManager.removeClearListener(handleClear);
      chatToastManager.removeListener(handleChatShow);
    };
  }, []);

  const topContainerStyle = useMemo(() => [styles.container, { top: top + vs(10) }], [top]);
  const bottomContainerStyle = useMemo(
    () => [styles.container, { bottom: bottom + vs(20) }],
    [bottom],
  );

  return (
    <>
      <View style={topContainerStyle} pointerEvents="box-none">
        <Message ref={topRef} />
      </View>
      <View style={bottomContainerStyle} pointerEvents="box-none">
        <Message ref={bottomRef} isBottom />
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 100000,
  },
});

export default ToastContainer;

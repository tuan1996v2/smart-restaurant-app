import React, { memo } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Song } from '../types';
import { useStyles } from '@/theme/useStyles';
import createStyles from '../SwipeableScreen.styles';

interface SongItemProps {
  item: Song;
}

const SongItem = ({ item }: SongItemProps) => {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.itemContainer}>
      <View style={styles.imageContainer}>
        <Image
          source={item.imageSrc}
          style={styles.image}
          contentFit="cover"
          cachePolicy="memory-disk"
          recyclingKey={String(item.id)}
          transition={0}
        />
      </View>
      <View style={styles.descriptionContainer}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.singer} numberOfLines={1}>
          {item.singer}
        </Text>
      </View>
    </View>
  );
};

export default memo(SongItem);

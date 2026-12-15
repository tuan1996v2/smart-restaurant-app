import React, { memo, useCallback } from 'react';
import { ESwipeType, SwipeableItemWrapper, type TItemKey } from '@/components/ui/swipeItem';
import { Song } from '../types';
import SongItem from './SongItem';
import { FullSwipeAction, LeftActions, RightActions } from './SwipeActionViews';
import { useStyles } from '@/theme/useStyles';
import createStyles from '../SwipeableScreen.styles';

interface SwipeableSongItemProps {
  item: Song;
  onDelete: (id: number) => void;
}

const LEFT_ACTIONS_VIEW = <LeftActions />;
const RIGHT_ACTIONS_VIEW = <RightActions />;
const DELETE_FULL_SWIPE_VIEW = <FullSwipeAction text="Delete" />;

const SwipeableSongItem = ({ item, onDelete }: SwipeableSongItemProps) => {
  const styles = useStyles(createStyles);
  const isLeftSwipe = item.type === ESwipeType.LEFT || item.type === ESwipeType.LEFT_RIGHT;
  const isRightSwipe = item.type === ESwipeType.RIGHT || item.type === ESwipeType.LEFT_RIGHT;
  const isRightFullSwipe = item.type === ESwipeType.RIGHT_FULL;
  const isLeftFullSwipe = item.type === ESwipeType.LEFT_FULL;

  const handleFullSwipe = useCallback(
    (key: TItemKey) => {
      onDelete(Number(key));
    },
    [onDelete],
  );

  return (
    <SwipeableItemWrapper
      id={item.id}
      animationType={item.type}
      leftSwipeView={isLeftSwipe ? LEFT_ACTIONS_VIEW : undefined}
      rightSwipeView={isRightSwipe ? RIGHT_ACTIONS_VIEW : undefined}
      onLeftFullSwipe={handleFullSwipe}
      onRightFullSwipe={handleFullSwipe}
      rightFullSwipeView={isRightFullSwipe ? DELETE_FULL_SWIPE_VIEW : undefined}
      leftFullSwipeView={isLeftFullSwipe ? DELETE_FULL_SWIPE_VIEW : undefined}
      leftSwipeViewContainerStyle={styles.swipeViewContainer}>
      <SongItem item={item} />
    </SwipeableItemWrapper>
  );
};

export default memo(SwipeableSongItem);

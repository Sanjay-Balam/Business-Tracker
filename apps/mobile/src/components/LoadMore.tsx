import { Pressable, StyleSheet } from 'react-native';
import { space } from '@/theme';
import { RowsSkeleton } from './Skeleton';
import { Text } from './Text';
import { useColors } from '@/lib/theme';

/** The parts of a useInfiniteQuery result that paging needs. */
type Paged = { hasNextPage: boolean; isFetchingNextPage: boolean; isFetchNextPageError: boolean; fetchNextPage: () => Promise<unknown> };

/** Loads the next page unless one is loading, or the last try failed (then the footer offers a retry). */
export function loadNext(q: Paged) {
  if (q.hasNextPage && !q.isFetchingNextPage && !q.isFetchNextPageError) void q.fetchNextPage();
}

/** Footer under a paged list: skeleton rows while the next page loads, a retry if it failed, else a hint. */
export function LoadMore({ query, endText }: { query: Paged; endText: string }) {
  const colors = useColors();
  if (query.isFetchingNextPage) return <RowsSkeleton count={3} />;
  if (query.isFetchNextPageError) {
    return (
      <Pressable onPress={() => void query.fetchNextPage()} accessibilityRole="button" hitSlop={8}>
        <Text variant="caption" color={colors.danger} style={styles.text}>
          Couldn't load more. Tap to try again.
        </Text>
      </Pressable>
    );
  }
  return (
    <Text variant="caption" style={styles.text}>
      {query.hasNextPage ? 'Scroll down to load more' : endText}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { textAlign: 'center', paddingVertical: space(4) },
});

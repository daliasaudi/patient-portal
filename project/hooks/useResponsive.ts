import { useMemo } from 'react';
import { useWindowDimensions, type ViewStyle } from 'react-native';
import { BREAKPOINTS, CONTENT_MAX } from '../utils/breakpoints';

export function useResponsive() {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const isSm = width >= BREAKPOINTS.sm;
    const isMd = width >= BREAKPOINTS.md;
    const isLg = width >= BREAKPOINTS.lg;
    const isXl = width >= BREAKPOINTS.xl;

    return {
      width,
      height,
      isSm,
      isMd,
      isLg,
      isXl,
      /** @deprecated alias — prefer isMd */
      isWide: isMd,
      /** alias for tablet+ layouts */
      isDesktop: isMd,
      /** auth split panel (login/register) */
      isSplit: isLg,
      /** persistent sidebar in Vitalis shell */
      showSidebar: isXl,
      horizontalPadding: isMd ? 24 : isSm ? 20 : 16,
      contentMax: CONTENT_MAX,
    };
  }, [width, height]);
}

/** Centered column with a max width — use inside scroll content. */
export function centeredMaxWidth(maxWidth: number): ViewStyle {
  return { maxWidth, width: '100%', alignSelf: 'center' };
}

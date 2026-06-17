import type { ViewStyle } from 'react-native';
import { CONTENT_MAX } from './breakpoints';

export function shellScrollContent(isMd: boolean): ViewStyle {
  return {
    padding: isMd ? 20 : 16,
    maxWidth: CONTENT_MAX.shell,
    width: '100%',
    alignSelf: 'center',
  };
}

export function onboardingScrollContent(isMd: boolean): ViewStyle {
  return {
    padding: isMd ? 24 : 20,
    paddingBottom: 120,
    maxWidth: CONTENT_MAX.onboarding,
    width: '100%',
    alignSelf: 'center',
  };
}

export function modalCardStyle(isMd: boolean): ViewStyle {
  if (isMd) {
    return {
      maxWidth: CONTENT_MAX.modal,
      width: '100%',
      alignSelf: 'center',
      borderRadius: 28,
      maxHeight: '90%',
    };
  }
  return {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '90%',
    width: '100%',
  };
}

export function modalBackdropStyle(isMd: boolean): ViewStyle {
  return isMd
    ? { flex: 1, justifyContent: 'center', padding: 24 }
    : { flex: 1, justifyContent: 'flex-end' };
}

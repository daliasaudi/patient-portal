import { Platform, type TextStyle } from 'react-native';

/** Removes the inner box border/outline on TextInput (especially on web). */
export const textInputInnerStyle: TextStyle = {
  borderWidth: 0,
  backgroundColor: 'transparent',
  ...(Platform.OS === 'web'
    ? ({
        outlineStyle: 'none',
        outlineWidth: 0,
        boxShadow: 'none',
      } as TextStyle)
    : null),
};

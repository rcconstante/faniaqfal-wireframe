import React from 'react';
import { View } from 'react-native';
import glyphs from '@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json';
export const Ionicons = ({ name, size, color, style }) => (
  <span
    style={{
      fontFamily: 'Ionicons',
      fontSize: size,
      lineHeight: 1,
      color,
      flexShrink: 0,
      ...style,
    }}
  >
    {String.fromCodePoint(glyphs[name] || 0)}
  </span>
);
export const SafeAreaProvider = ({ children }) => children,
  SafeAreaView = View,
  useSafeAreaInsets = () => ({ top: 0, bottom: 8, left: 0, right: 0 });
export const Paths = {},
  File = class {},
  launchImageLibraryAsync = async () => ({ canceled: true });

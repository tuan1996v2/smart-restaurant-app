module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-.*|@react-native-.*|@shopify/flash-list|expo|expo-.*|@expo/.*|zustand|nanoid|escape-string-regexp|query-string|decode-uri-component|split-on-first|filter-obj|@callstack)/)',
  ],
};

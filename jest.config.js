/** @type {import('jest').Config} */
module.exports = {
    preset: 'jest-expo',
    testPathIgnorePatterns: [
        '/node_modules/',
        '/android/',
        '/ios/',
    ],
    moduleNameMapper: {
        '^@/(.*)$': '<rootDir>/src/$1',
        '^@/core/(.*)$': '<rootDir>/src/core/$1',
        '^@/components/(.*)$': '<rootDir>/src/components/$1',
        '^@/data/(.*)$': '<rootDir>/src/data/$1',
    },
    setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
    transformIgnorePatterns: [
        'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|ffmpeg-kit-react-native)',
    ],
    collectCoverageFrom: [
        'src/**/*.{ts,tsx}',
        '!src/**/*.d.ts',
        '!src/**/__tests__/**',
    ],
};

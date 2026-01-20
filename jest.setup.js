// Jest setup file
// Mock native modules that don't work in Jest environment

jest.mock('ffmpeg-kit-react-native', () => ({
    FFmpegKit: {
        execute: jest.fn().mockResolvedValue({
            getSessionId: () => 1,
            getReturnCode: () => ({ getValue: () => 0, isSuccess: () => true }),
            getAllLogsAsString: () => Promise.resolve(''),
        }),
        cancel: jest.fn().mockResolvedValue(undefined),
    },
    FFmpegKitConfig: {
        enableStatisticsCallback: jest.fn(),
    },
    ReturnCode: {
        isSuccess: (code: any) => code?.getValue?.() === 0,
        isCancel: (code: any) => code?.getValue?.() === 255,
    },
}));

jest.mock('expo-file-system', () => ({
    cacheDirectory: 'file:///cache/',
    documentDirectory: 'file:///documents/',
    getInfoAsync: jest.fn().mockResolvedValue({ exists: true, size: 1000 }),
    makeDirectoryAsync: jest.fn().mockResolvedValue(undefined),
    deleteAsync: jest.fn().mockResolvedValue(undefined),
    readDirectoryAsync: jest.fn().mockResolvedValue([]),
}));

// Silence React Native logs during tests
global.console = {
    ...console,
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
};

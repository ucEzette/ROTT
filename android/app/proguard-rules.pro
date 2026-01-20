# ProGuard Configuration for ROTT
# Android obfuscation and optimization rules

# ============ General Rules ============

# Keep source file names and line numbers for crash reports
-keepattributes SourceFile,LineNumberTable

# Remove verbose logging in release builds
-assumenosideeffects class android.util.Log {
    public static int v(...);
    public static int d(...);
    public static int i(...);
}

# Remove console.log equivalents
-assumenosideeffects class java.io.PrintStream {
    public void println(...);
}

# ============ React Native ============

# Keep React Native classes
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }

# Keep native modules
-keepclassmembers class * {
    @com.facebook.react.uimanager.annotations.ReactProp *;
    @com.facebook.react.uimanager.annotations.ReactPropGroup *;
}

# ============ Expo Modules ============

-keep class expo.modules.** { *; }
-keep class host.exp.exponent.** { *; }

# ============ FFmpegKit ============

-keep class com.arthenica.ffmpegkit.** { *; }
-keep class com.arthenica.smartexception.** { *; }

# ============ Supabase / OkHttp ============

-dontwarn okhttp3.**
-dontwarn okio.**
-dontwarn javax.annotation.**
-keep class okhttp3.** { *; }
-keep interface okhttp3.** { *; }

# ============ React Native Skia ============

-keep class com.shopify.reactnative.skia.** { *; }

# ============ React Native Reanimated ============

-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# ============ MMKV ============

-keep class com.tencent.mmkv.** { *; }

# ============ RevenueCat ============

-keep class com.revenuecat.purchases.** { *; }
-keep class com.android.vending.billing.** { *; }

# ============ Hermes Engine ============

-keep class com.facebook.hermes.unicode.** { *; }
-keep class com.facebook.jni.** { *; }

# ============ Security: Obfuscate App Classes ============

# Obfuscate all app-specific business logic
-repackageclasses 'com.rott.app.obf'
-allowaccessmodification
-overloadaggressively

# Encrypt string constants (requires additional plugin)
# -renamesourcefileattribute ""

# ============ Remove Debug Info ============

-dontnote **
-dontwarn **
-dontpreverify

# Strip out debugging calls
-assumenosideeffects class kotlin.jvm.internal.Intrinsics {
    public static void checkParameterIsNotNull(...);
    public static void checkNotNullParameter(...);
}

# ============ Optimization ============

-optimizations !code/simplification/arithmetic,!code/simplification/cast,!field/*,!class/merging/*
-optimizationpasses 5

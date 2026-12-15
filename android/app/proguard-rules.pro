# Production R8 / ProGuard rules for React Native 0.88 + Nitro Modules + Expo SDK 58

# React Native & Hermes
-keep class com.facebook.hermes.unicode.** { *; }
-keep class com.facebook.jni.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# Reanimated 4 & Worklets
-keep class com.swmansion.reanimated.** { *; }
-keep class com.swmansion.worklets.** { *; }

# Nitro Modules (MMKV v4, RN Video v7)
-keep class com.margelo.nitro.** { *; }
-keep @androidx.annotation.Keep class * { *; }
-keep @com.facebook.proguard.annotations.DoNotStrip class * { *; }
-keepclassmembers class * {
    @com.facebook.proguard.annotations.DoNotStrip *;
}

# Expo Modules Core
-keep class expo.modules.** { *; }

# Firebase & OkHttp
-dontwarn okhttp3.**
-dontwarn okio.**
-keepattributes Signature,InnerClasses,EnclosingMethod

# ===== SHIFTAK PRO — ProGuard/R8 Rules =====

# ---- Capacitor / WebView ----
-keepclassmembers class * extends com.getcapacitor.BridgeActivity {
    public *;
}
-keep class com.getcapacitor.** { *; }
-keep class com.google.android.gms.** { *; }
-dontwarn com.google.android.gms.**

# ---- JavaScript Interface ----
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# ---- Keep serialization models ----
-keepclassmembers class * {
    @com.google.gson.annotations.SerializedName <fields>;
}
-keep class * implements android.os.Parcelable {
    public static final android.os.Parcelable$Creator *;
}

# ---- Keep crash reporting ----
-keep class io.sentry.** { *; }
-dontwarn io.sentry.**

# ---- Keep WebSocket / fetch ----
-keep class okhttp3.** { *; }
-dontwarn okhttp3.**
-keep class okio.** { *; }
-dontwarn okio.**

# ---- General ----
-keepattributes *Annotation*
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
-keep class com.ali.shiftakpro.** { *; }

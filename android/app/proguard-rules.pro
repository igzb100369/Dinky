# Reglas R8 / ProGuard para DINKY (Capacitor Android release)
# Mantiene ofuscación activa protegiendo los puentes JavaScript <-> Android y Firebase.

-renamesourcefileattribute SourceFile
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# Capacitor core y plugins
-keep class com.getcapacitor.** { *; }
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.PluginMethod public *;
}
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# AndroidX / SplashScreen / Cordova plugins
-keep class androidx.core.splashscreen.** { *; }
-keep class org.apache.cordova.** { *; }

# Firebase / Play Services (si se añaden plugins nativos)
-dontwarn com.google.firebase.**
-dontwarn com.google.android.gms.**
-keepattributes RuntimeVisibleAnnotations,RuntimeVisibleParameterAnnotations

# Eliminar logs de depuración en release
-assumenosideeffects class android.util.Log {
    public static boolean isLoggable(java.lang.String, int);
    public static int v(...);
    public static int d(...);
    public static int i(...);
}

# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# WorkManager (pulled in by the live-update plugin) opens its database by calling the empty constructor of the
# class Room generated, WorkDatabase_Impl. The shrinker keeps the class but removes that constructor, so the app
# crashed on start ("NoSuchMethodException: WorkDatabase_Impl.<init>") in the version that first carried the plugin.
# Keep the constructor of every generated Room database.
-keep class * extends androidx.room.RoomDatabase { <init>(); }

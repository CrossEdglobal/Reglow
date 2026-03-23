package com.reglowapp;

import android.content.Context;
import com.facebook.react.ReactInstanceManager;

/**
 * Class responsible of loading Flipper inside your React Native application. This is the release
 * build variant which has Flipper disabled by default, but this can be enabled by manually
 * changing this class.
 */
public class ReactNativeFlipper {
  public static void initializeFlipper(Context context, ReactInstanceManager reactInstanceManager) {
    // Do nothing as Flipper is disabled in release builds
  }
}

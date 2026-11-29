package com.cddgacha.icespear;

import android.app.Application;
import android.util.Log;
import com.google.android.gms.games.PlayGamesSdk;

public class CddApplication extends Application {
    private static final String TAG = "CddApplication";

    @Override
    public void onCreate() {
        super.onCreate();
        try {
            PlayGamesSdk.initialize(this);
        } catch (Throwable t) {
            Log.w(TAG, "PlayGamesSdk.initialize skipped: " + t.getMessage());
        }
    }
}

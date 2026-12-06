package com.dzharii.flappyc;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;

public final class MainActivity extends Activity {
    private static final int REQUEST_PHOTO_ACCESS = 1;

    private GameView gameView;
    private Button photoPermissionButton;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        FrameLayout root = new FrameLayout(this);
        gameView = new GameView(this);
        photoPermissionButton = new Button(this);
        photoPermissionButton.setText("Use Camera photos as background");
        photoPermissionButton.setAllCaps(false);
        photoPermissionButton.setAlpha(0.92f);
        photoPermissionButton.setOnClickListener(view -> requestPhotoPermission());

        int margin = Math.round(getResources().getDisplayMetrics().density * 12.0f);
        FrameLayout.LayoutParams buttonLayout =
                new FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.WRAP_CONTENT,
                        FrameLayout.LayoutParams.WRAP_CONTENT,
                        Gravity.TOP | Gravity.END);
        buttonLayout.setMargins(margin, margin, margin, margin);
        root.addView(
                gameView,
                new FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT,
                        FrameLayout.LayoutParams.MATCH_PARENT));
        root.addView(photoPermissionButton, buttonLayout);
        setContentView(root);
        applyPhotoPermissionState();
    }

    @Override
    protected void onResume() {
        super.onResume();
        applyPhotoPermissionState();
    }

    @Override
    public void onRequestPermissionsResult(
            int requestCode,
            String[] permissions,
            int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQUEST_PHOTO_ACCESS) {
            applyPhotoPermissionState();
        }
    }

    private void requestPhotoPermission() {
        requestPermissions(
                new String[] {
                    Manifest.permission.READ_MEDIA_IMAGES,
                    Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED
                },
                REQUEST_PHOTO_ACCESS);
    }

    private void applyPhotoPermissionState() {
        boolean granted =
                checkSelfPermission(Manifest.permission.READ_MEDIA_IMAGES)
                                == PackageManager.PERMISSION_GRANTED
                        || checkSelfPermission(
                                        Manifest.permission
                                                .READ_MEDIA_VISUAL_USER_SELECTED)
                                == PackageManager.PERMISSION_GRANTED;
        gameView.setPhotoAccessGranted(granted);
        photoPermissionButton.setVisibility(granted ? View.GONE : View.VISIBLE);
    }
}


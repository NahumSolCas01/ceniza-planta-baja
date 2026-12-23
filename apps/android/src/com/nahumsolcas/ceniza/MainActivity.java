package com.nahumsolcas.ceniza;

import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Muestra el juego (assets/game) a pantalla completa. No pide permisos ni usa internet. */
public class MainActivity extends Activity {
  private WebView web;

  @Override
  protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams lp = getWindow().getAttributes();
      lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      getWindow().setAttributes(lp);
    }
    web = new WebView(this);
    web.setBackgroundColor(Color.BLACK);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100);
    web.setWebViewClient(new WebViewClient());
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    setContentView(web);
    web.requestFocus();
    web.loadUrl("file:///android_asset/game/index.html");
  }

  @Override
  public void onWindowFocusChanged(boolean focus) {
    super.onWindowFocusChanged(focus);
    if (focus) getWindow().getDecorView().setSystemUiVisibility(
        View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  /** Atrás hace lo mismo que Esc: abre o cierra el diario. En el menú principal, sale. */
  @Override
  public void onBackPressed() {
    web.evaluateJavascript(
        "(function(){if(!window.G||G.state!=='play')return 'salir';for(const t of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(t,{code:'Escape'}));return 'ok'})()",
        r -> { if (r == null || r.contains("salir") || r.equals("null")) finish(); });
  }

  @Override
  protected void onPause() { web.onPause(); super.onPause(); }

  @Override
  protected void onResume() { super.onResume(); web.onResume(); }

  @Override
  protected void onDestroy() { web.destroy(); super.onDestroy(); }
}

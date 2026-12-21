package br.rpcarscity.arrancada3d;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;

/**
 * Arrancada 3D - RPcarsCity (Android).
 * O jogo fica DENTRO do APK (assets/www) e abre numa WebView em tela cheia, sem navegador e sem barra de endereço.
 * Os arquivos são servidos em https://appassets.androidplatform.net/ (origem segura e fixa:
 * contas locais, dinheiro e garagem em localStorage não se perdem entre aberturas).
 * Internet só é usada para o modo ONLINE (servidor multiplayer).
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/assets/www/Arrancada_3D.html";
    private WebView web;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        perfAndroid();
        createWebView();
        immersive();
    }

    /** Desempenho: ritmo estável de 60 Hz (telas 90/120 Hz oscilam e esquentam), sem throttling térmico forçado e sem reduzir gráficos. */
    private void perfAndroid() {
        try {
            if (Build.VERSION.SDK_INT >= 24) {
                try { getWindow().setSustainedPerformanceMode(true); } catch (Throwable ignored) { }
            }
            if (Build.VERSION.SDK_INT >= 23) {
                android.view.Display d = getWindowManager().getDefaultDisplay();
                android.view.Display.Mode cur = d.getMode(), best = null;
                for (android.view.Display.Mode m : d.getSupportedModes()) {
                    if (m.getPhysicalWidth() != cur.getPhysicalWidth() || m.getPhysicalHeight() != cur.getPhysicalHeight()) continue;
                    if (Math.abs(m.getRefreshRate() - 60f) < 1.5f) { best = m; break; }
                }
                if (best != null) {
                    WindowManager.LayoutParams lp = getWindow().getAttributes();
                    lp.preferredDisplayModeId = best.getModeId();
                    getWindow().setAttributes(lp);
                }
            }
        } catch (Throwable ignored) { }
    }

    private void createWebView() {
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#07060c"));
        web.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        setContentView(web);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setLoadsImagesAutomatically(true);
        try { s.setOffscreenPreRaster(false); } catch (Throwable ignored) { }
        if (Build.VERSION.SDK_INT >= 26) { try { s.setSafeBrowsingEnabled(false); } catch (Throwable ignored) { } }
        s.setBuiltInZoomControls(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> true);

        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true; // links externos abrem no navegador do sistema, nunca dentro do jogo
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // memória acabou / processo gráfico caiu: recria a tela em vez de fechar o app
                runOnUiThread(() -> {
                    try { ((android.view.ViewGroup) web.getParent()).removeView(web); web.destroy(); } catch (Exception ignored) { }
                    createWebView();
                    immersive();
                });
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "RPCCApp");
        web.loadUrl(START);
    }

    /** Ponte para o jogo verificar atualização (sem CORS): só baixa texto de https://rpcarscity-eta.vercel.app/ */
    private class Bridge {
        /** Versão REAL do app instalado (versionName do APK, ex.: 4.22.0). O aviso de "Nova versão" compara com isto. */
        @android.webkit.JavascriptInterface
        public String ver() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (Exception e) { return ""; }
        }

        @android.webkit.JavascriptInterface
        public void get(final String id, final String url) {
            new Thread(() -> {
                String out = "";
                try {
                    if (url != null && (url.startsWith("https://rpcarscity-eta.vercel.app/") || url.startsWith("https://rpcarscity.vercel.app/") || url.startsWith("https://rpcarscity.onrender.com/"))) {
                        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                        c.setConnectTimeout(8000);
                        c.setReadTimeout(10000);
                        c.setUseCaches(false);
                        c.setRequestProperty("Cache-Control", "no-cache");
                        int rc = c.getResponseCode();
                        if (rc != 200) out = "ERR:" + rc;
                        if (rc == 200) {
                            InputStream in = c.getInputStream();
                            ByteArrayOutputStream bo = new ByteArrayOutputStream();
                            byte[] buf = new byte[8192];
                            int n, tot = 0;
                            while ((n = in.read(buf)) > 0 && tot < 600000) { bo.write(buf, 0, n); tot += n; }
                            in.close();
                            out = bo.toString("UTF-8");
                        }
                        c.disconnect();
                    }
                } catch (Exception e) { out = "ERR:net"; }
                final String r = out;
                runOnUiThread(() -> {
                    if (web != null) web.evaluateJavascript("window.__rpccGet&&window.__rpccGet(" + JSONObject.quote(id) + "," + JSONObject.quote(r) + ")", null);
                });
            }).start();
        }
    }

    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) immersive();
    }

    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); immersive(); }
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }

    @Override public void onBackPressed() {
        // o botão voltar não fecha o jogo sem querer: só minimiza
        moveTaskToBack(true);
    }

    @Override protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}

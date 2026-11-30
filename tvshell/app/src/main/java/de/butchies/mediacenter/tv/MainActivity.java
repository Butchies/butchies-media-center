package de.butchies.mediacenter.tv;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.net.HttpURLConnection;
import java.net.URL;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Butchies Media Center – TV-App. Öffnet direkt das eigene Media Center (Anmeldeseite, Start-Animation, Oberfläche
 * kommen vom Server). Adressen: zuerst Heimnetz, sonst von unterwegs. Keine Zugangsdaten in der App.
 */
public class MainActivity extends Activity {
    private static final String[] SERVERS = {
            "http://192.168.178.25:8097/",
            "https://butchies-groove.duckdns.org:8920/"
    };
    private static final String OFFLINE = "file:///android_asset/offline.html";

    private FrameLayout root;
    private WebView web;
    private WebChromeClient chrome;
    private View customView;
    private WebChromeClient.CustomViewCallback customCb;
    private long lastBack;
    private volatile int attempt;
    private boolean showingOffline;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        setContentView(root);
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setup();
        hideBars();
        connect();
    }

    private void setup() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);   // damit auch der Ton der Start-Animation sofort läuft
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setAllowFileAccess(true);
        // als Fernseher melden, damit die Oberfläche die TV-Ansicht (Fernbedienung) nimmt
        Matcher m = Pattern.compile("Chrome/([0-9.]+)").matcher(s.getUserAgentString());
        String chromeVer = m.find() ? m.group(1) : "110.0.0.0";
        s.setUserAgentString("Mozilla/5.0 (Linux; Android 9; AFTMM Build/PS7233) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/"
                + chromeVer + " Safari/537.36 Android TV BMC-TV/4.0");
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void retry() { runOnUiThread(MainActivity.this::connect); }
        }, "BmcTv");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame() && !showingOffline) showOffline();
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return false; }
        });
        chrome = new WebChromeClient() {
            @Override
            public void onShowCustomView(View v, CustomViewCallback cb) {
                if (customView != null) { cb.onCustomViewHidden(); return; }
                customView = v; customCb = cb;
                root.addView(v, new FrameLayout.LayoutParams(-1, -1));
                web.setVisibility(View.GONE);
                hideBars();
            }

            @Override
            public void onHideCustomView() {
                if (customView == null) return;
                root.removeView(customView);
                customView = null;
                web.setVisibility(View.VISIBLE);
                if (customCb != null) customCb.onCustomViewHidden();
                customCb = null;
            }
        };
        web.setWebChromeClient(chrome);
    }

    /** Server suchen: erst Heimnetz, dann Internet-Adresse. Klappt keine, kommt die eigene Fehlerseite. */
    private void connect() {
        final int my = ++attempt;
        showingOffline = false;
        new Thread(() -> {
            for (String base : SERVERS) {
                if (my != attempt) return;
                if (reachable(base)) {
                    final String url = base + "web/index.html";
                    runOnUiThread(() -> { if (my == attempt) web.loadUrl(url); });
                    return;
                }
            }
            runOnUiThread(() -> { if (my == attempt) showOffline(); });
        }, "bmc-connect").start();
    }

    private boolean reachable(String base) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(base + "System/Info/Public").openConnection();
            c.setConnectTimeout(2500);
            c.setReadTimeout(3500);
            return c.getResponseCode() == 200;
        } catch (Exception e) {
            return false;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private void showOffline() {
        showingOffline = true;
        web.loadUrl(OFFLINE);
    }

    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (f) hideBars();
    }

    @Override
    public boolean onKeyDown(int code, KeyEvent e) {
        if (code == KeyEvent.KEYCODE_BACK) {
            if (customView != null) { chrome.onHideCustomView(); return true; }
            if (!showingOffline && web.canGoBack()) { web.goBack(); return true; }
            long now = System.currentTimeMillis();
            if (now - lastBack < 2500) { finish(); return true; }
            lastBack = now;
            Toast.makeText(this, "Zum Beenden nochmal Zurück drücken", Toast.LENGTH_SHORT).show();
            return true;
        }
        return super.onKeyDown(code, e);
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); hideBars(); }

    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }
}

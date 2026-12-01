package de.butchies.mediacenter.tv;

import android.app.Activity;
import android.app.UiModeManager;
import android.content.res.Configuration;
import android.content.Intent;
import android.content.pm.PackageManager;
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
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONException;

import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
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
    private static final int PLAY = 1;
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
        // Fernseher: die normale Oberfläche (wie am PC) laden; die Kennung „ButchiesTV“ schaltet auf dem Server die
        // große Anzeige, die Fernbedienung, die QR-Anmeldung und den Geräte-Player ein
        Matcher m = Pattern.compile("Chrome/([0-9.]+)").matcher(s.getUserAgentString());
        String chromeVer = m.find() ? m.group(1) : "110.0.0.0";
        UiModeManager ui = (UiModeManager) getSystemService(UI_MODE_SERVICE);
        boolean tv = ui != null && ui.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION;
        tv = tv || !getPackageManager().hasSystemFeature(PackageManager.FEATURE_TOUCHSCREEN);
        if (tv) s.setUserAgentString("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/"
                + chromeVer + " Safari/537.36 ButchiesTV/" + BuildConfig.VERSION_NAME);
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void retry() { runOnUiThread(MainActivity.this::connect); }

            /** Film mit dem Hardware-Player abspielen. Nur Adressen des eigenen Media Centers. */
            @JavascriptInterface
            public void play(String url, String item, double seconds, String subtitles) {
                if (url == null || item == null || !item.matches("[0-9a-fA-F-]{32,36}")) return;
                final ArrayList<String> subs = new ArrayList<>();
                try {
                    JSONArray list = new JSONArray(subtitles);
                    for (int i = 0; i < list.length(); i++) subs.add(list.getString(i));
                } catch (JSONException e) {
                    subs.clear();
                }
                for (String base : SERVERS) {
                    if (url.startsWith(base + "Videos/")) {
                        for (int i = subs.size() - 1; i >= 0; i--) if (!subs.get(i).startsWith(base + "Videos/")) subs.remove(i);
                        runOnUiThread(() -> startActivityForResult(new Intent(MainActivity.this, PlayerActivity.class)
                                .putExtra(PlayerActivity.URL, url).putExtra(PlayerActivity.ITEM, item)
                                .putStringArrayListExtra(PlayerActivity.SUBTITLES, subs)
                                .putExtra(PlayerActivity.POSITION, (long) (seconds * 1000)), PLAY));
                        return;
                    }
                }
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Unbekannte Server-Adresse", Toast.LENGTH_LONG).show());
            }
        }, "BmcTv");
        final WebAssets assets = new WebAssets(getAssets(), SERVERS);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return assets.open(r.getMethod(), r.getUrl());     // null = ganz normal vom Server laden
            }

            @Override
            public void onPageFinished(WebView v, String url) { v.requestFocus(); }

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

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PLAY || data == null) return;
        String item = data.getStringExtra(PlayerActivity.ITEM);   // in play() geprüft: nur Hex und Bindestriche
        long ms = data.getLongExtra(PlayerActivity.POSITION, 0);
        web.evaluateJavascript("window.bmcNativeDone&&window.bmcNativeDone('" + item + "'," + ms + ")", null);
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
            if (showingOffline) { askExit(); return true; }
            web.evaluateJavascript("window.bmcTvBack?window.bmcTvBack():'back'", answer -> {
                if ("\"done\"".equals(answer)) return;
                if (!"\"exit\"".equals(answer) && web.canGoBack()) web.goBack();
                else askExit();
            });
            return true;
        }
        if (code == KeyEvent.KEYCODE_MENU) {
            web.evaluateJavascript("window.bmcTvMenu&&window.bmcTvMenu()", null);
            return true;
        }
        return super.onKeyDown(code, e);
    }

    private void askExit() {
        long now = System.currentTimeMillis();
        if (now - lastBack < 2500) { finish(); return; }
        lastBack = now;
        Toast.makeText(this, "Zum Beenden nochmal Zurück drücken", Toast.LENGTH_SHORT).show();
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); hideBars(); }

    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }
}

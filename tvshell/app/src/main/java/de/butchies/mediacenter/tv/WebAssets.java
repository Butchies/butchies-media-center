package de.butchies.mediacenter.tv;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Liefert die großen, unveränderlichen Dateien der Weboberfläche aus der App statt vom Server.
 * Nur wenn es sicher dieselbe Datei ist: entweder steht die Prüfsumme im Dateinamen, oder die Seite verlangt genau
 * den Stand, der in der App liegt (…bundle.js?&lt;Stand&gt;). Alles andere kommt wie immer vom Server.
 */
final class WebAssets {
    private static final Pattern HASHED = Pattern.compile(".*\\.[0-9a-f]{16,}\\..*");
    private final AssetManager assets;
    private final String[] servers;
    private final String build;

    WebAssets(AssetManager assets, String[] servers) {
        this.assets = assets;
        this.servers = servers;
        String id = "";
        try (BufferedReader r = new BufferedReader(new InputStreamReader(assets.open("web/BUILD"), "UTF-8"))) {
            String line = r.readLine();
            if (line != null) id = line.trim();
        } catch (IOException ignored) {
            // App ohne mitgelieferte Oberfläche: alles vom Server
        }
        build = id;
    }

    WebResourceResponse open(String method, Uri url) {
        if (!"GET".equals(method)) return null;
        String full = url.toString();
        String prefix = null;
        for (String base : servers) if (full.startsWith(base + "web/")) prefix = base;
        String path = url.getPath();
        if (prefix == null || path == null) return null;
        int at = path.indexOf("/web/");
        if (at < 0) return null;
        String name = path.substring(at + 5);
        if (name.isEmpty() || name.contains("..")) return null;
        boolean same = HASHED.matcher(name).matches()
                || (name.endsWith(".bundle.js") && !build.isEmpty() && build.equals(url.getEncodedQuery()));
        if (!same) return null;
        String mime = mime(name);
        if (mime == null) return null;
        try {
            InputStream in = assets.open("web/" + name);
            Map<String, String> head = new HashMap<>();
            head.put("Cache-Control", "public, max-age=31536000, immutable");
            return new WebResourceResponse(mime, mime.startsWith("text/") ? "utf-8" : null, 200, "OK", head, in);
        } catch (IOException e) {
            return null;
        }
    }

    private static String mime(String n) {
        if (n.endsWith(".js")) return "text/javascript";
        if (n.endsWith(".css")) return "text/css";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".woff2")) return "font/woff2";
        if (n.endsWith(".woff")) return "font/woff";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".jpg")) return "image/jpeg";
        if (n.endsWith(".svg")) return "image/svg+xml";
        if (n.endsWith(".wasm")) return "application/wasm";
        return null;
    }
}

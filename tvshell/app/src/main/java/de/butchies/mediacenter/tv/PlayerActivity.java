package de.butchies.mediacenter.tv;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;

import org.videolan.libvlc.LibVLC;
import org.videolan.libvlc.Media;
import org.videolan.libvlc.MediaPlayer;
import org.videolan.libvlc.interfaces.IMedia;
import org.videolan.libvlc.util.VLCVideoLayout;

import java.util.ArrayList;
import java.util.Locale;

/**
 * Butchies-Player der App: Direct Stream mit dem VLC-Kern (libVLC, LGPL). Bild zuerst über den Hardware-Decoder des
 * Geräts, klappt das nicht, per Software. Der Ton wird von libVLC dekodiert. Es wird nichts auf dem NAS umgerechnet.
 */
public class PlayerActivity extends Activity {
    static final String URL = "url";
    static final String ITEM = "item";
    static final String POSITION = "position";
    static final String SUBTITLES = "subtitles";
    private static final long HIDE_AFTER = 5000;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable hide = () -> this.controls.setVisibility(View.GONE);

    private LibVLC vlc;
    private MediaPlayer player;
    private VLCVideoLayout video;
    private LinearLayout controls;
    private SeekBar seek;
    private TextView time;
    private Button playButton;
    private Button decoderButton;
    private long position;
    private long length;
    private boolean software;
    private boolean subtitlesAdded;
    private boolean ended;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        position = b != null ? b.getLong(POSITION) : getIntent().getLongExtra(POSITION, 0);
        software = b != null && b.getBoolean("software");
        buildViews();
    }

    private void buildViews() {
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        video = new VLCVideoLayout(this);
        root.addView(video, new FrameLayout.LayoutParams(-1, -1));
        View touch = new View(this);
        touch.setOnClickListener(v -> {
            if (controls.getVisibility() == View.VISIBLE) controls.setVisibility(View.GONE); else showControls();
        });
        root.addView(touch, new FrameLayout.LayoutParams(-1, -1));

        controls = new LinearLayout(this);
        controls.setOrientation(LinearLayout.VERTICAL);
        controls.setBackgroundColor(0xCC0B1020);
        controls.setPadding(24, 16, 24, 16);
        time = new TextView(this);
        time.setTextColor(Color.WHITE);
        controls.addView(time);
        seek = new SeekBar(this);
        seek.setKeyProgressIncrement(10);            // Sekunden je Tastendruck
        seek.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override
            public void onProgressChanged(SeekBar s, int value, boolean fromUser) {
                if (fromUser) { seekTo(value * 1000L); showControls(); }
            }

            @Override
            public void onStartTrackingTouch(SeekBar s) { }

            @Override
            public void onStopTrackingTouch(SeekBar s) { }
        });
        controls.addView(seek, new LinearLayout.LayoutParams(-1, -2));
        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER);
        button(row, "-10 s", () -> seekTo(position - 10000));
        playButton = button(row, "Pause", this::togglePlay);
        button(row, "+30 s", () -> seekTo(position + 30000));
        button(row, "Ton", () -> chooseTrack(true));
        button(row, "Untertitel", () -> chooseTrack(false));
        decoderButton = button(row, "", this::switchDecoder);
        controls.addView(row);
        root.addView(controls, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM));
        setContentView(root);
    }

    private Button button(LinearLayout row, String text, Runnable action) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setOnClickListener(v -> { action.run(); showControls(); });
        row.addView(b, new LinearLayout.LayoutParams(0, -2, 1));
        return b;
    }

    @Override
    protected void onStart() {
        super.onStart();
        ArrayList<String> options = new ArrayList<>();
        options.add("--http-reconnect");
        vlc = new LibVLC(this, options);
        player = new MediaPlayer(vlc);
        player.attachViews(video, null, true, false);
        player.setEventListener(this::onPlayerEvent);
        start();
        showControls();
    }

    /** Film ab der gemerkten Position laden (auch beim Wechsel des Decoders). */
    private void start() {
        subtitlesAdded = false;
        Media media = new Media(vlc, Uri.parse(getIntent().getStringExtra(URL)));
        media.setHWDecoderEnabled(!software, false);   // false: libVLC darf selbst auf Software ausweichen
        media.addOption(":network-caching=1500");
        if (position > 0) media.addOption(":start-time=" + String.format(Locale.US, "%.3f", position / 1000.0));
        player.setMedia(media);
        media.release();
        player.play();
        // Wächter: manche Fernseher melden beim Hardware-Decoder keinen Fehler, zeigen aber nur Schwarz (kein Bild).
        // Läuft nach 10 s kein Bild bzw. keine Zeit weiter -> automatisch auf Software-Decoder umschalten.
        final long startAt = position;
        voutSeen = false;
        handler.removeCallbacks(watchdog);
        watchdog = () -> {
            if (player == null || software || ended) return;
            if (!voutSeen || (player.isPlaying() && player.getTime() <= startAt + 500)) {
                software = true;
                toast("Kein Bild mit Hardware-Decoder – schalte auf Software um");
                player.stop();
                start();
            }
        };
        handler.postDelayed(watchdog, 10000);
        decoderButton.setText(software ? "Decoder: Software" : "Decoder: Auto");
    }

    private boolean voutSeen;
    private Runnable watchdog = () -> {};

    private void onPlayerEvent(MediaPlayer.Event e) {
        if (player == null) return;
        switch (e.type) {
            case MediaPlayer.Event.Playing:
                playButton.setText("Pause");
                if (!subtitlesAdded) {
                    subtitlesAdded = true;
                    ArrayList<String> subs = getIntent().getStringArrayListExtra(SUBTITLES);
                    if (subs != null) for (String s : subs) player.addSlave(IMedia.Slave.Type.Subtitle, Uri.parse(s), false);
                }
                break;
            case MediaPlayer.Event.Vout:
                if (e.getVoutCount() > 0) voutSeen = true;
                break;
            case MediaPlayer.Event.Paused:
                playButton.setText("Weiter");
                break;
            case MediaPlayer.Event.LengthChanged:
                length = player.getLength();
                seek.setMax((int) (length / 1000));
                showTime();
                break;
            case MediaPlayer.Event.TimeChanged:
                position = player.getTime();
                seek.setProgress((int) (position / 1000));
                showTime();
                break;
            case MediaPlayer.Event.EndReached:
                ended = true;
                if (length > 0) position = length;
                finish();
                break;
            case MediaPlayer.Event.EncounteredError:
                // nicht im Ereignis-Aufruf selbst neu starten
                handler.post(() -> {
                    if (player == null) return;
                    if (!software) {
                        software = true;
                        toast("Hardware-Decoder ging nicht, versuche Software");
                        player.stop();
                        start();
                    } else {
                        toast("Der Film kann auf diesem Gerät nicht abgespielt werden");
                        finish();
                    }
                });
                break;
            default:
                break;
        }
    }

    private void togglePlay() {
        if (player.isPlaying()) player.pause(); else player.play();
    }

    private void seekTo(long ms) {
        position = Math.max(0, length > 0 ? Math.min(ms, length - 1000) : ms);
        player.setTime(position);
        showTime();
    }

    private void switchDecoder() {
        software = !software;
        player.stop();
        start();
    }

    private void chooseTrack(boolean audio) {
        MediaPlayer.TrackDescription[] tracks = audio ? player.getAudioTracks() : player.getSpuTracks();
        if (tracks == null || tracks.length == 0) {
            toast(audio ? "Keine Tonspur gefunden" : "Keine Untertitel vorhanden");
            return;
        }
        int current = audio ? player.getAudioTrack() : player.getSpuTrack();
        String[] names = new String[tracks.length];
        int checked = -1;
        for (int i = 0; i < tracks.length; i++) {
            names[i] = tracks[i].name;
            if (tracks[i].id == current) checked = i;
        }
        new AlertDialog.Builder(this)
                .setTitle(audio ? "Ton" : "Untertitel")
                .setSingleChoiceItems(names, checked, (dialog, which) -> {
                    if (player != null) {
                        if (audio) player.setAudioTrack(tracks[which].id); else player.setSpuTrack(tracks[which].id);
                    }
                    dialog.dismiss();
                })
                .show();
    }

    private void showControls() {
        if (controls.getVisibility() != View.VISIBLE) {
            controls.setVisibility(View.VISIBLE);
            playButton.requestFocus();
        }
        handler.removeCallbacks(hide);
        handler.postDelayed(hide, HIDE_AFTER);
    }

    private void showTime() {
        time.setText(format(position) + " / " + format(length));
    }

    private static String format(long ms) {
        long s = ms / 1000;
        return String.format(Locale.US, "%d:%02d:%02d", s / 3600, (s / 60) % 60, s % 60);
    }

    private void toast(String text) {
        Toast.makeText(this, text, Toast.LENGTH_LONG).show();
    }

    /** Fernbedienung: ohne Leiste spulen/pausieren, mit Leiste normal zwischen den Knöpfen wechseln. */
    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (player == null) return super.dispatchKeyEvent(e);
        int code = e.getKeyCode();
        boolean down = e.getAction() == KeyEvent.ACTION_DOWN;
        boolean visible = controls.getVisibility() == View.VISIBLE;
        if (code == KeyEvent.KEYCODE_VOLUME_UP || code == KeyEvent.KEYCODE_VOLUME_DOWN || code == KeyEvent.KEYCODE_VOLUME_MUTE) {
            return super.dispatchKeyEvent(e);
        }
        if (code == KeyEvent.KEYCODE_BACK) {
            if (!visible) return super.dispatchKeyEvent(e);
            if (!down) controls.setVisibility(View.GONE);
            return true;
        }
        if (code == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE || code == KeyEvent.KEYCODE_MEDIA_PLAY || code == KeyEvent.KEYCODE_MEDIA_PAUSE) {
            if (down) { togglePlay(); showControls(); }
            return true;
        }
        if (code == KeyEvent.KEYCODE_MEDIA_REWIND || (!visible && code == KeyEvent.KEYCODE_DPAD_LEFT)) {
            if (down) seekTo(position - 10000);
            return true;
        }
        if (code == KeyEvent.KEYCODE_MEDIA_FAST_FORWARD || (!visible && code == KeyEvent.KEYCODE_DPAD_RIGHT)) {
            if (down) seekTo(position + 30000);
            return true;
        }
        if (down) {
            showControls();
            if (!visible) return true;   // erster Druck blendet nur die Leiste ein
        }
        return super.dispatchKeyEvent(e);
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        if (controls.getVisibility() == View.VISIBLE) showControls();
        return super.dispatchTouchEvent(e);
    }

    /** Position an die Oberfläche zurückgeben (Weiterschauen). */
    @Override
    public void finish() {
        if (!ended && player != null && player.getTime() > 0) position = player.getTime();
        setResult(RESULT_OK, new Intent().putExtra(ITEM, getIntent().getStringExtra(ITEM)).putExtra(POSITION, position));
        super.finish();
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        b.putLong(POSITION, position);
        b.putBoolean("software", software);
        super.onSaveInstanceState(b);
    }

    @Override
    protected void onStop() {
        handler.removeCallbacksAndMessages(null);
        MediaPlayer old = player;
        player = null;
        old.setEventListener(null);
        old.stop();
        old.detachViews();
        old.release();
        vlc.release();
        super.onStop();
    }
}

package com.cddgacha.icespear;

import android.app.Activity;
import android.content.Context;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.games.AchievementsClient;
import com.google.android.gms.games.GamesSignInClient;
import com.google.android.gms.games.LeaderboardsClient;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.Player;
import com.google.android.gms.games.PlayerLevelInfo;
import com.google.android.gms.games.SnapshotsClient;
import com.google.android.gms.games.achievement.Achievement;
import com.google.android.gms.games.achievement.AchievementBuffer;
import com.google.android.gms.games.leaderboard.LeaderboardScore;
import com.google.android.gms.games.leaderboard.LeaderboardScoreBuffer;
import com.google.android.gms.games.leaderboard.LeaderboardVariant;
import com.google.android.gms.games.snapshot.Snapshot;
import com.google.android.gms.games.snapshot.SnapshotMetadataChange;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.text.DateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;

@CapacitorPlugin(name = "PlayGames")
public class PlayGamesPlugin extends Plugin {

    private static final String PLACEHOLDER_PROJECT_ID = "000000000000";

    private static final String[] KNOWN_ACHIEVEMENT_KEYS = new String[] {
        "ach_first_summon",
        "ach_hero_collector",
        "ach_hero_master",
        "ach_rarity_ssr",
        "ach_level_10",
        "ach_level_25",
        "ach_patrol_done",
        "ach_forge_master",
        "ach_first_victory",
        "ach_wealthy",
        "ach_tycoon",
        "ach_cloud_save"
    };

    private String getStringResourceByName(String name) {
        if (name == null || name.isEmpty()) return "";
        Context ctx = getContext();
        int resId = ctx.getResources().getIdentifier(name, "string", ctx.getPackageName());
        if (resId == 0) return "";
        try {
            String value = ctx.getString(resId);
            return value != null ? value.trim() : "";
        } catch (Exception e) {
            return "";
        }
    }

    private String resolvePlayId(String keyOrId) {
        if (keyOrId == null) return "";
        String trimmed = keyOrId.trim();
        if (trimmed.isEmpty()) return "";
        String mapped = getStringResourceByName(trimmed);
        if (!mapped.isEmpty()) return mapped;
        // If caller already passed a Play Console ID (typically starts with CgkI...), allow it directly
        if (!trimmed.startsWith("ach_") && !trimmed.startsWith("lb_")) {
            return trimmed;
        }
        return "";
    }

    private Map<String, String> buildReverseAchievementMap() {
        Map<String, String> reverse = new HashMap<>();
        for (String key : KNOWN_ACHIEVEMENT_KEYS) {
            String playId = getStringResourceByName(key);
            if (!playId.isEmpty()) {
                reverse.put(playId, key);
            }
        }
        return reverse;
    }

    private boolean isProjectConfigured() {
        String projectId = getStringResourceByName("game_services_project_id");
        return !projectId.isEmpty() && !PLACEHOLDER_PROJECT_ID.equals(projectId);
    }

    private boolean isPlayServicesAvailable() {
        int status = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(getContext());
        return status == ConnectionResult.SUCCESS;
    }

    private JSObject playerToJson(Player player) {
        JSObject obj = new JSObject();
        if (player == null) return obj;
        obj.put("playerId", player.getPlayerId());
        obj.put("displayName", player.getDisplayName());
        Uri avatarUri = player.getHiResImageUri() != null ? player.getHiResImageUri() : player.getIconImageUri();
        if (avatarUri != null) {
            obj.put("avatarImageUrl", avatarUri.toString());
        }
        String title = player.getTitle();
        PlayerLevelInfo levelInfo = player.getLevelInfo();
        if (levelInfo != null && levelInfo.getCurrentLevel() != null) {
            int lvl = levelInfo.getCurrentLevel().getLevelNumber();
            obj.put("level", lvl);
            if (title == null || title.isEmpty()) {
                title = "Nivel " + lvl;
            }
        }
        if (title != null && !title.isEmpty()) {
            obj.put("title", title);
        }
        return obj;
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        JSObject res = new JSObject();
        boolean available = isPlayServicesAvailable();
        boolean configured = isProjectConfigured();
        String serverClientId = getStringResourceByName("play_games_server_client_id");

        res.put("native", true);
        res.put("playServicesAvailable", available);
        res.put("configured", available && configured);
        res.put("hasServerClientId", !serverClientId.isEmpty());
        if (!available) {
            res.put("message", "Google Play Services no está disponible o actualizado en este dispositivo.");
        } else if (!configured) {
            res.put(
                "message",
                "SDK nativo de Play Games v2 instalado. Falta configurar game_services_project_id en android/app/src/main/res/values/games-ids.xml con el Project ID de Google Play Console."
            );
        } else {
            res.put("message", "Google Play Games Services v2 listo.");
        }
        call.resolve(res);
    }

    @PluginMethod
    public void isAuthenticated(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null || !isPlayServicesAvailable() || !isProjectConfigured()) {
            JSObject res = new JSObject();
            res.put("isAuthenticated", false);
            call.resolve(res);
            return;
        }

        GamesSignInClient signInClient = PlayGames.getGamesSignInClient(activity);
        signInClient
            .isAuthenticated()
            .addOnCompleteListener(task -> {
                boolean authenticated = task.isSuccessful() && task.getResult() != null && task.getResult().isAuthenticated();
                if (!authenticated) {
                    JSObject res = new JSObject();
                    res.put("isAuthenticated", false);
                    call.resolve(res);
                    return;
                }
                fetchCurrentPlayerAndResolve(activity, call, true);
            });
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity no disponible.");
            return;
        }
        if (!isPlayServicesAvailable()) {
            call.reject("Google Play Services no está disponible en este dispositivo.");
            return;
        }
        if (!isProjectConfigured()) {
            call.reject(
                "Falta el Project ID de Google Play Console en android/app/src/main/res/values/games-ids.xml (game_services_project_id)."
            );
            return;
        }

        GamesSignInClient signInClient = PlayGames.getGamesSignInClient(activity);
        signInClient
            .signIn()
            .addOnCompleteListener(task -> {
                if (!task.isSuccessful() || task.getResult() == null || !task.getResult().isAuthenticated()) {
                    String msg = task.getException() != null
                        ? task.getException().getMessage()
                        : "No se completó el inicio de sesión en Google Play Games.";
                    call.reject(msg);
                    return;
                }
                fetchCurrentPlayerAndResolve(activity, call, true);
            });
    }

    private void fetchCurrentPlayerAndResolve(Activity activity, PluginCall call, boolean authenticated) {
        PlayGames.getPlayersClient(activity)
            .getCurrentPlayer()
            .addOnSuccessListener(player -> {
                JSObject res = new JSObject();
                res.put("isAuthenticated", authenticated);
                res.put("player", playerToJson(player));
                call.resolve(res);
            })
            .addOnFailureListener(err -> {
                JSObject res = new JSObject();
                res.put("isAuthenticated", authenticated);
                res.put("warning", err.getMessage());
                call.resolve(res);
            });
    }

    @PluginMethod
    public void requestServerSideAccess(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity no disponible.");
            return;
        }
        String clientId = call.getString("serverClientId", "");
        if (clientId == null || clientId.trim().isEmpty()) {
            clientId = getStringResourceByName("play_games_server_client_id");
        }
        if (clientId.isEmpty()) {
            call.reject("Falta play_games_server_client_id en games-ids.xml.");
            return;
        }
        boolean forceRefresh = Boolean.TRUE.equals(call.getBoolean("forceRefreshToken", false));
        PlayGames.getGamesSignInClient(activity)
            .requestServerSideAccess(clientId, forceRefresh)
            .addOnSuccessListener(authCode -> {
                JSObject res = new JSObject();
                res.put("serverAuthCode", authCode);
                call.resolve(res);
            })
            .addOnFailureListener(err -> call.reject("Error solicitando serverAuthCode: " + err.getMessage()));
    }

    @PluginMethod
    public void unlockAchievement(PluginCall call) {
        Activity activity = getActivity();
        String key = call.getString("id", "");
        String playId = resolvePlayId(key);
        if (activity == null || !isProjectConfigured()) {
            call.reject("Play Games no está configurado.");
            return;
        }
        if (playId.isEmpty()) {
            call.reject("ID de logro no configurado en games-ids.xml para: " + key);
            return;
        }
        AchievementsClient client = PlayGames.getAchievementsClient(activity);
        client
            .unlockImmediate(playId)
            .addOnSuccessListener(unused -> {
                JSObject res = new JSObject();
                res.put("success", true);
                res.put("playId", playId);
                call.resolve(res);
            })
            .addOnFailureListener(err -> call.reject("No se pudo desbloquear el logro: " + err.getMessage()));
    }

    @PluginMethod
    public void incrementAchievement(PluginCall call) {
        Activity activity = getActivity();
        String key = call.getString("id", "");
        Integer stepsObj = call.getInt("steps", 1);
        int steps = stepsObj != null ? Math.max(1, stepsObj) : 1;
        String playId = resolvePlayId(key);
        if (activity == null || !isProjectConfigured()) {
            call.reject("Play Games no está configurado.");
            return;
        }
        if (playId.isEmpty()) {
            call.reject("ID de logro incremental no configurado en games-ids.xml para: " + key);
            return;
        }
        AchievementsClient client = PlayGames.getAchievementsClient(activity);
        client
            .incrementImmediate(playId, steps)
            .addOnSuccessListener(unlocked -> {
                JSObject res = new JSObject();
                res.put("success", true);
                res.put("unlocked", Boolean.TRUE.equals(unlocked));
                call.resolve(res);
            })
            .addOnFailureListener(err -> call.reject("No se pudo incrementar el logro: " + err.getMessage()));
    }

    @PluginMethod
    public void getAchievements(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null || !isProjectConfigured()) {
            JSObject res = new JSObject();
            res.put("playerAchievements", new JSArray());
            call.resolve(res);
            return;
        }
        Map<String, String> reverseMap = buildReverseAchievementMap();
        PlayGames.getAchievementsClient(activity)
            .load(false)
            .addOnSuccessListener(annotated -> {
                JSArray list = new JSArray();
                AchievementBuffer buffer = annotated != null ? annotated.get() : null;
                if (buffer != null) {
                    try {
                        for (Achievement ach : buffer) {
                            JSObject item = new JSObject();
                            String playId = ach.getAchievementId();
                            String localId = reverseMap.containsKey(playId) ? reverseMap.get(playId) : playId;
                            item.put("id", localId);
                            item.put("playId", playId);
                            int state = ach.getState();
                            String stateStr = state == Achievement.STATE_UNLOCKED
                                ? "UNLOCKED"
                                : (state == Achievement.STATE_HIDDEN ? "HIDDEN" : "REVEALED");
                            item.put("achievementState", stateStr);
                            if (ach.getType() == Achievement.TYPE_INCREMENTAL) {
                                item.put("currentSteps", ach.getCurrentSteps());
                                item.put("totalSteps", ach.getTotalSteps());
                            }
                            if (ach.getLastUpdatedTimestamp() > 0) {
                                item.put("unlockedAt", ach.getLastUpdatedTimestamp());
                            }
                            list.put(item);
                        }
                    } finally {
                        buffer.release();
                    }
                }
                JSObject res = new JSObject();
                res.put("playerAchievements", list);
                call.resolve(res);
            })
            .addOnFailureListener(err -> call.reject("Error al cargar logros: " + err.getMessage()));
    }

    @PluginMethod
    public void showAchievementsUI(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null || !isProjectConfigured()) {
            call.reject("Play Games no está configurado.");
            return;
        }
        PlayGames.getAchievementsClient(activity)
            .getAchievementsIntent()
            .addOnSuccessListener(intent -> startActivityForResult(call, intent, "onNativeUiClosed"))
            .addOnFailureListener(err -> call.reject("No se pudo abrir la pantalla de logros: " + err.getMessage()));
    }

    @PluginMethod
    public void submitScore(PluginCall call) {
        Activity activity = getActivity();
        String key = call.getString("id", "");
        Double scoreVal = call.getDouble("score", 0.0);
        long score = scoreVal != null ? Math.max(0L, Math.round(scoreVal)) : 0L;
        String playId = resolvePlayId(key);
        if (activity == null || !isProjectConfigured()) {
            call.reject("Play Games no está configurado.");
            return;
        }
        if (playId.isEmpty()) {
            call.reject("ID de marcador no configurado en games-ids.xml para: " + key);
            return;
        }
        PlayGames.getLeaderboardsClient(activity)
            .submitScoreImmediate(playId, score)
            .addOnSuccessListener(data -> {
                JSObject res = new JSObject();
                res.put("success", true);
                res.put("score", score);
                call.resolve(res);
            })
            .addOnFailureListener(err -> call.reject("No se pudo enviar la puntuación: " + err.getMessage()));
    }

    @PluginMethod
    public void getLeaderboardScores(PluginCall call) {
        Activity activity = getActivity();
        String key = call.getString("id", "");
        Integer maxObj = call.getInt("maxResults", 20);
        int maxResults = maxObj != null ? Math.min(25, Math.max(1, maxObj)) : 20;
        String playId = resolvePlayId(key);
        if (activity == null || !isProjectConfigured()) {
            call.reject("Play Games no está configurado.");
            return;
        }
        if (playId.isEmpty()) {
            call.reject("ID de marcador no configurado en games-ids.xml para: " + key);
            return;
        }

        PlayGames.getPlayersClient(activity)
            .getCurrentPlayerId()
            .addOnCompleteListener(idTask -> {
                final String currentPlayerId = idTask.isSuccessful() ? idTask.getResult() : "";
                LeaderboardsClient client = PlayGames.getLeaderboardsClient(activity);
                client
                    .loadTopScores(
                        playId,
                        LeaderboardVariant.TIME_SPAN_ALL_TIME,
                        LeaderboardVariant.COLLECTION_PUBLIC,
                        maxResults
                    )
                    .addOnSuccessListener(annotated -> {
                        JSArray entries = new JSArray();
                        LeaderboardsClient.LeaderboardScores scores = annotated != null ? annotated.get() : null;
                        if (scores != null) {
                            try {
                                LeaderboardScoreBuffer buffer = scores.getScores();
                                DateFormat df = DateFormat.getDateInstance(DateFormat.SHORT);
                                for (LeaderboardScore item : buffer) {
                                    JSObject entry = new JSObject();
                                    entry.put("rank", item.getRank());
                                    Player holder = item.getScoreHolder();
                                    String pid = holder != null ? holder.getPlayerId() : ("rank_" + item.getRank());
                                    entry.put("playerId", pid);
                                    entry.put("gamerTag", item.getScoreHolderDisplayName());
                                    Uri avatar = item.getScoreHolderHiResImageUri() != null
                                        ? item.getScoreHolderHiResImageUri()
                                        : item.getScoreHolderIconImageUri();
                                    entry.put("avatarUrl", avatar != null ? avatar.toString() : "/assets/portraits/edacorn icono.webp");
                                    entry.put("score", item.getRawScore());
                                    entry.put("formattedScore", item.getDisplayScore());
                                    entry.put("isCurrentPlayer", !currentPlayerId.isEmpty() && currentPlayerId.equals(pid));
                                    entry.put("date", item.getTimestampMillis() > 0 ? df.format(new Date(item.getTimestampMillis())) : "");
                                    entries.put(entry);
                                }
                            } finally {
                                scores.release();
                            }
                        }
                        JSObject res = new JSObject();
                        res.put("id", key);
                        res.put("entries", entries);
                        call.resolve(res);
                    })
                    .addOnFailureListener(err -> call.reject("Error cargando marcador: " + err.getMessage()));
            });
    }

    @PluginMethod
    public void showLeaderboardUI(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null || !isProjectConfigured()) {
            call.reject("Play Games no está configurado.");
            return;
        }
        String key = call.getString("id", "");
        String playId = resolvePlayId(key);
        LeaderboardsClient client = PlayGames.getLeaderboardsClient(activity);
        if (!playId.isEmpty()) {
            client
                .getLeaderboardIntent(playId)
                .addOnSuccessListener(intent -> startActivityForResult(call, intent, "onNativeUiClosed"))
                .addOnFailureListener(err -> call.reject("No se pudo abrir el marcador: " + err.getMessage()));
        } else {
            client
                .getAllLeaderboardsIntent()
                .addOnSuccessListener(intent -> startActivityForResult(call, intent, "onNativeUiClosed"))
                .addOnFailureListener(err -> call.reject("No se pudieron abrir los marcadores: " + err.getMessage()));
        }
    }

    @PluginMethod
    public void saveSnapshot(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null || !isProjectConfigured()) {
            call.reject("Play Games no está configurado.");
            return;
        }
        String slotId = call.getString("slotId", "slot_primary_cdd");
        String title = call.getString("title", "CDD Gacha 2 Save");
        String payload = call.getString("data", "");
        if (payload == null || payload.isEmpty()) {
            call.reject("Datos de guardado vacíos.");
            return;
        }

        SnapshotsClient snapshotsClient = PlayGames.getSnapshotsClient(activity);
        snapshotsClient
            .open(slotId, true, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED)
            .addOnSuccessListener(dataOrConflict -> {
                Snapshot snapshot = dataOrConflict.getData();
                if (snapshot == null) {
                    call.reject("No se pudo abrir el espacio de guardado en la nube.");
                    return;
                }
                byte[] bytes = payload.getBytes(StandardCharsets.UTF_8);
                snapshot.getSnapshotContents().writeBytes(bytes);
                SnapshotMetadataChange metadataChange = new SnapshotMetadataChange.Builder()
                    .setDescription(title != null ? title : "CDD Gacha 2 Save")
                    .build();
                snapshotsClient
                    .commitAndClose(snapshot, metadataChange)
                    .addOnSuccessListener(meta -> {
                        JSObject res = new JSObject();
                        res.put("success", true);
                        res.put("timestamp", meta.getLastModifiedTimestamp());
                        call.resolve(res);
                    })
                    .addOnFailureListener(err -> call.reject("Error guardando Snapshot en la nube: " + err.getMessage()));
            })
            .addOnFailureListener(err -> call.reject("No se pudo abrir Snapshots de Play Games: " + err.getMessage()));
    }

    @PluginMethod
    public void loadSnapshot(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null || !isProjectConfigured()) {
            call.reject("Play Games no está configurado.");
            return;
        }
        String slotId = call.getString("slotId", "slot_primary_cdd");
        SnapshotsClient snapshotsClient = PlayGames.getSnapshotsClient(activity);
        snapshotsClient
            .open(slotId, false, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED)
            .addOnSuccessListener(dataOrConflict -> {
                Snapshot snapshot = dataOrConflict.getData();
                if (snapshot == null) {
                    JSObject res = new JSObject();
                    res.put("found", false);
                    call.resolve(res);
                    return;
                }
                try {
                    byte[] bytes = snapshot.getSnapshotContents().readFully();
                    String dataStr = new String(bytes, StandardCharsets.UTF_8);
                    long lastModified = snapshot.getMetadata().getLastModifiedTimestamp();
                    String description = snapshot.getMetadata().getDescription();
                    snapshotsClient.discardAndClose(snapshot);
                    JSObject res = new JSObject();
                    res.put("found", true);
                    res.put("data", dataStr);
                    res.put("title", description);
                    res.put("timestamp", lastModified);
                    call.resolve(res);
                } catch (IOException e) {
                    snapshotsClient.discardAndClose(snapshot);
                    call.reject("Error leyendo Snapshot de Play Games: " + e.getMessage());
                }
            })
            .addOnFailureListener(err -> call.reject("No se pudo cargar Snapshot de Play Games: " + err.getMessage()));
    }

    @ActivityCallback
    private void onNativeUiClosed(PluginCall call, ActivityResult result) {
        JSObject res = new JSObject();
        res.put("closed", true);
        call.resolve(res);
    }
}

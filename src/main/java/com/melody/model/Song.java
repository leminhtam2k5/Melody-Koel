package com.melody.model;

import java.util.regex.Pattern;

public class Song {
    private static final Pattern REMOTE_DEMO = Pattern.compile(
        "^https://www\\.soundhelix\\.com/examples/mp3/SoundHelix-Song-(1[0-2]|[1-9])\\.mp3$");
    private static final Pattern LOCAL_DEMO = Pattern.compile(
        "/media/4d656c6f-6479-4000-8000-0000000000(0[1-9]|1[0-2])\\.mp3$");
    private long id;
    private String title;
    private String artist;
    private String album;
    private String genre;
    private int durationSeconds;
    private String coverUrl;
    private String audioUrl;
    private boolean active;
    private long playCount;
    private long likeCount;
    private boolean demoEngagement;

    public Song(long id, String title, String artist, String album, String genre,
                int durationSeconds, String coverUrl, String audioUrl, boolean active) {
        this(id, title, artist, album, genre, durationSeconds, coverUrl, audioUrl, active, 0, 0);
    }

    public Song(long id, String title, String artist, String album, String genre,
                int durationSeconds, String coverUrl, String audioUrl, boolean active,
                long playCount, long likeCount) {
        this(id,title,artist,album,genre,durationSeconds,coverUrl,audioUrl,active,playCount,likeCount,false);
    }

    public Song(long id, String title, String artist, String album, String genre,
                int durationSeconds, String coverUrl, String audioUrl, boolean active,
                long playCount, long likeCount, boolean demoEngagement) {
        this.demoEngagement = demoEngagement;
        this.playCount = playCount;
        this.likeCount = likeCount;
        this.id = id;
        this.title = title;
        this.artist = artist;
        this.album = album;
        this.genre = genre;
        this.durationSeconds = durationSeconds;
        this.coverUrl = coverUrl;
        this.audioUrl = audioUrl;
        this.active = active;
    }

    public long getId() { return id; }
    public String getTitle() { return title; }
    public String getArtist() { return artist; }
    public String getAlbum() { return album; }
    public String getGenre() { return genre; }
    public int getDurationSeconds() { return durationSeconds; }
    public String getDurationLabel() {
        return String.format(java.util.Locale.ROOT,"%d:%02d",durationSeconds/60,durationSeconds%60);
    }
    public String getCoverUrl() { return coverUrl; }
    public String getAudioUrl() { return audioUrl; }
    public String getDemoAudioCredit() {
        if(audioUrl==null)return "";
        var sample=REMOTE_DEMO.matcher(audioUrl);
        if(sample.matches())return "Audio: SoundHelix sample "+sample.group(1);
        int number=localDemoNumber(audioUrl);
        return number==0 ? "" : "Audio: SoundHelix sample "+number;
    }

    public static int localDemoNumber(String path) {
        var local=LOCAL_DEMO.matcher(path);
        return local.find() ? Integer.parseInt(local.group(1)) : 0;
    }
    public boolean isActive() { return active; }
    public long getPlayCount() { return playCount; }
    public long getLikeCount() { return likeCount; }
    public boolean isDemoEngagement() { return demoEngagement; }
}

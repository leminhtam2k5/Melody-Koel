package com.melody.model;

public class Playlist {
    private final long id;
    private final String name;
    private final int songCount;
    private final String coverUrl;

    public Playlist(long id, String name, int songCount) {
        this(id, name, songCount, null);
    }
    public Playlist(long id, String name, int songCount, String coverUrl) {
        this.coverUrl = coverUrl;
        this.id = id;
        this.name = name;
        this.songCount = songCount;
    }

    public long getId() { return id; }
    public String getName() { return name; }
    public int getSongCount() { return songCount; }
    public String getCoverUrl() { return coverUrl; }
    public String getInitial() {
        if (name == null || name.isBlank()) return "♫";
        return new String(Character.toChars(name.strip().codePointAt(0))).toUpperCase(java.util.Locale.ROOT);
    }
}
package com.melody.dao;

import com.melody.config.DB;
import com.melody.model.Song;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class SongDAO {
    private static final String COLUMNS = "id,title,artist,album,genre,duration_seconds,cover_url,audio_url,is_active";

    public List<Song> featured() throws SQLException {
        return query("SELECT " + COLUMNS + " FROM songs WHERE is_active=1 AND review_status='APPROVED' ORDER BY created_at DESC,id DESC LIMIT 24", null);
    }

    // Displayed engagement = real activity + separate demo seed counters.
    private static final String ENGAGEMENT = ", (play_count + demo_play_count) AS display_plays, " +
        "(demo_like_count + (SELECT COUNT(*) FROM favorites f WHERE f.song_id=songs.id)) AS display_likes, " +
        "(demo_play_count > 0 OR demo_like_count > 0) AS demo_engagement ";

    public Song mostPopular() throws SQLException {
        String sql = "SELECT " + COLUMNS + ENGAGEMENT +
            "FROM songs WHERE is_active=1 AND review_status='APPROVED' " +
            "ORDER BY (display_plays + display_likes) DESC, created_at DESC, id DESC LIMIT 1";
        try (Connection c=DB.getConnection(); PreparedStatement p=c.prepareStatement(sql);
             ResultSet r=p.executeQuery()) {
            return r.next()?engagementSong(r):null;
        }
    }

    // Same ranking for Home (10) and the full chart (30).
    public List<Song> topCharts(int limit) throws SQLException {
        String sql = "SELECT " + COLUMNS + ENGAGEMENT +
            "FROM songs WHERE is_active=1 AND review_status='APPROVED' AND (play_count+demo_play_count)>0 " +
            "ORDER BY display_plays DESC, id DESC LIMIT ?";
        List<Song> ranked = new ArrayList<>();
        try (Connection c=DB.getConnection(); PreparedStatement p=c.prepareStatement(sql)) {
            p.setInt(1,Math.min(30,Math.max(1,limit)));
            try(ResultSet r=p.executeQuery()){
                while(r.next())ranked.add(engagementSong(r));
            }
        }
        return ranked;
    }

    public Song publishedById(long id) throws SQLException {
        String sql = "SELECT " + COLUMNS + ENGAGEMENT +
            "FROM songs WHERE id=? AND is_active=1 AND review_status='APPROVED'";
        try(Connection c=DB.getConnection(); PreparedStatement p=c.prepareStatement(sql)){
            p.setLong(1,id);
            try(ResultSet r=p.executeQuery()){return r.next()?engagementSong(r):null;}
        }
    }

    private Song engagementSong(ResultSet r) throws SQLException {
        return new Song(r.getLong("id"),r.getString("title"),r.getString("artist"),r.getString("album"),
            r.getString("genre"),r.getInt("duration_seconds"),r.getString("cover_url"),r.getString("audio_url"),
            r.getBoolean("is_active"),r.getLong("display_plays"),r.getLong("display_likes"),r.getBoolean("demo_engagement"));
    }

    public List<Song> search(String term) throws SQLException {
        if (term == null || term.isBlank()) return query("SELECT " + COLUMNS + " FROM songs WHERE is_active=1 AND review_status='APPROVED' ORDER BY created_at DESC,id DESC", null);
        String sql = "SELECT " + COLUMNS + " FROM songs WHERE is_active=1 AND review_status='APPROVED' AND " +
            "(title LIKE ? OR artist LIKE ? OR album LIKE ? OR genre LIKE ?) ORDER BY title";
        String value = "%" + term.trim() + "%";
        return query(sql, ps -> {
            for (int i = 1; i <= 4; i++) ps.setString(i, value);
        });
    }

    public List<Song> byAlbum(String album,String artist) throws SQLException {
        return query("SELECT "+COLUMNS+" FROM songs WHERE is_active=1 AND review_status='APPROVED' AND album=? AND artist=? ORDER BY title",p->{p.setString(1,album);p.setString(2,artist);});
    }
    public List<Song> byGenre(String genre) throws SQLException {
        return query("SELECT "+COLUMNS+" FROM songs WHERE is_active=1 AND review_status='APPROVED' AND genre=? ORDER BY title",p->p.setString(1,genre));
    }
    public Song findForAdmin(long id) throws SQLException {
        return query("SELECT " + COLUMNS + " FROM songs WHERE id=?", p -> p.setLong(1, id))
            .stream().findFirst().orElse(null);
    }

    public void create(String title, String artist, String album, String genre,
                       int duration, String cover, String audio) throws SQLException {
        String sql = "INSERT INTO songs(title,artist,album,genre,duration_seconds,cover_url,audio_url) VALUES(?,?,?,?,?,?,?)";
        try (Connection c = DB.getConnection(); PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, title.trim()); ps.setString(2, artist.trim());
            ps.setString(3, blankToNull(album)); ps.setString(4, blankToNull(genre));
            ps.setInt(5, Math.max(0, duration)); ps.setString(6, blankToNull(cover));
            ps.setString(7, audio.trim()); ps.executeUpdate();
        }
    }

    public boolean update(long id, String title, String artist, String album, String genre,
                       int duration, String cover, String audio) throws SQLException {
        String sql = "UPDATE songs SET title=?,artist=?,album=?,genre=?,duration_seconds=?,cover_url=?,audio_url=? WHERE id=?";
        try (Connection c = DB.getConnection(); PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, title.trim()); ps.setString(2, artist.trim());
            ps.setString(3, blankToNull(album)); ps.setString(4, blankToNull(genre));
            ps.setInt(5, Math.max(0, duration)); ps.setString(6, blankToNull(cover));
            ps.setString(7, audio.trim()); ps.setLong(8, id); return ps.executeUpdate()>0;
        }
    }

    public boolean deactivate(long id) throws SQLException {
        try (Connection c = DB.getConnection(); PreparedStatement ps = c.prepareStatement("UPDATE songs SET is_active=0 WHERE id=?")) {
            ps.setLong(1, id); return ps.executeUpdate()>0;
        }
    }

    private List<Song> query(String sql, Binder binder) throws SQLException {
        List<Song> songs = new ArrayList<>();
        try (Connection c = DB.getConnection(); PreparedStatement ps = c.prepareStatement(sql)) {
            if (binder != null) binder.bind(ps);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) songs.add(new Song(
                    rs.getLong("id"), rs.getString("title"), rs.getString("artist"),
                    rs.getString("album"), rs.getString("genre"), rs.getInt("duration_seconds"),
                    rs.getString("cover_url"), rs.getString("audio_url"), rs.getBoolean("is_active")
                ));
            }
        }
        return songs;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    @FunctionalInterface
    private interface Binder { void bind(PreparedStatement ps) throws SQLException; }
}

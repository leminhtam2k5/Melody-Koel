package com.melody.dao;

import com.melody.config.DB;
import com.melody.model.Playlist;
import com.melody.model.Song;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class LibraryDAO {
    public List<Playlist> playlists(long userId) throws SQLException {
        String sql = "SELECT p.id,p.name,COUNT(s.id) AS song_count, " +
            "(SELECT s2.cover_url FROM playlist_songs ps2 JOIN songs s2 ON s2.id=ps2.song_id " +
            "WHERE ps2.playlist_id=p.id AND s2.is_active=1 AND s2.review_status='APPROVED' " +
            "AND s2.cover_url IS NOT NULL AND TRIM(s2.cover_url)<>'' ORDER BY ps2.added_at,ps2.song_id LIMIT 1) AS cover_url " +
            "FROM playlists p " +
            "LEFT JOIN playlist_songs ps ON ps.playlist_id=p.id " +
            "LEFT JOIN songs s ON s.id=ps.song_id AND s.is_active=1 AND s.review_status='APPROVED' " +
            "WHERE p.user_id=? GROUP BY p.id,p.name ORDER BY p.created_at DESC";
        List<Playlist> result = new ArrayList<>();
        try (Connection c=DB.getConnection(); PreparedStatement ps=c.prepareStatement(sql)) {
            ps.setLong(1,userId);
            try(ResultSet rs=ps.executeQuery()) {
                while(rs.next()) result.add(new Playlist(rs.getLong("id"),rs.getString("name"),rs.getInt("song_count"),rs.getString("cover_url")));
            }
        }
        return result;
    }

    public void createPlaylist(long userId, String name) throws SQLException {
        try(Connection c=DB.getConnection(); PreparedStatement ps=c.prepareStatement("INSERT INTO playlists(user_id,name) VALUES(?,?)")) {
            ps.setLong(1,userId); ps.setString(2,name.trim()); ps.executeUpdate();
        }
    }

    // Create a playlist and its first published track in one transaction.
    public long createPlaylistWithSong(long userId, String name, long songId) throws SQLException {
        try (Connection c=DB.getConnection()) {
            c.setAutoCommit(false);
            try {
                long playlistId;
                try (PreparedStatement ps=c.prepareStatement("INSERT INTO playlists(user_id,name) VALUES(?,?)", Statement.RETURN_GENERATED_KEYS)) {
                    ps.setLong(1,userId);
                    ps.setString(2,name.trim());
                    ps.executeUpdate();
                    try (ResultSet keys=ps.getGeneratedKeys()) {
                        if (!keys.next()) throw new SQLException("Playlist id was not generated.");
                        playlistId=keys.getLong(1);
                    }
                }
                try (PreparedStatement ps=c.prepareStatement(
                        "INSERT INTO playlist_songs(playlist_id,song_id) SELECT ?,id FROM songs WHERE id=? AND is_active=1 AND review_status='APPROVED'")) {
                    ps.setLong(1,playlistId);
                    ps.setLong(2,songId);
                    if (ps.executeUpdate()!=1) {
                        c.rollback();
                        return -1;
                    }
                }
                c.commit();
                return playlistId;
            } catch (SQLException ex) {
                try { c.rollback(); } catch (SQLException rollback) { ex.addSuppressed(rollback); }
                throw ex;
            }
        }
    }

    public boolean addSong(long userId, long playlistId, long songId) throws SQLException {
        String sql = "INSERT IGNORE INTO playlist_songs(playlist_id,song_id) " +
            "SELECT p.id,? FROM playlists p JOIN songs s ON s.id=? AND s.is_active=1 AND s.review_status='APPROVED' WHERE p.id=? AND p.user_id=?";
        try(Connection c=DB.getConnection(); PreparedStatement ps=c.prepareStatement(sql)) {
            ps.setLong(1,songId); ps.setLong(2,songId); ps.setLong(3,playlistId); ps.setLong(4,userId);
            return ps.executeUpdate()>0;
        }
    }

    public void removeSong(long userId, long playlistId, long songId) throws SQLException {
        String sql="DELETE ps FROM playlist_songs ps JOIN playlists p ON p.id=ps.playlist_id WHERE p.user_id=? AND p.id=? AND ps.song_id=?";
        try(Connection c=DB.getConnection(); PreparedStatement ps=c.prepareStatement(sql)) {
            ps.setLong(1,userId); ps.setLong(2,playlistId); ps.setLong(3,songId); ps.executeUpdate();
        }
    }

    public List<Song> favorites(long userId) throws SQLException {
        String sql="SELECT s.id,s.title,s.artist,s.album,s.genre,s.duration_seconds,s.cover_url,s.audio_url,s.is_active " +
            "FROM favorites f JOIN songs s ON s.id=f.song_id WHERE f.user_id=? AND s.is_active=1 AND s.review_status='APPROVED' ORDER BY f.created_at DESC";
        return songs(sql,userId);
    }

    public List<Song> playlistSongs(long userId, long playlistId) throws SQLException {
        String sql="SELECT s.id,s.title,s.artist,s.album,s.genre,s.duration_seconds,s.cover_url,s.audio_url,s.is_active " +
            "FROM playlist_songs ps JOIN playlists p ON p.id=ps.playlist_id JOIN songs s ON s.id=ps.song_id " +
            "WHERE p.user_id=? AND p.id=? AND s.is_active=1 AND s.review_status='APPROVED' ORDER BY ps.added_at DESC,s.id DESC";
        List<Song> result=new ArrayList<>();
        try(Connection c=DB.getConnection(); PreparedStatement ps=c.prepareStatement(sql)) {
            ps.setLong(1,userId); ps.setLong(2,playlistId);
            try(ResultSet rs=ps.executeQuery()) { while(rs.next()) result.add(mapSong(rs)); }
        }
        return result;
    }

    public String playlistName(long userId,long playlistId) throws SQLException {
        try(Connection c=DB.getConnection(); PreparedStatement ps=c.prepareStatement("SELECT name FROM playlists WHERE id=? AND user_id=?")) {
            ps.setLong(1,playlistId); ps.setLong(2,userId);
            try(ResultSet rs=ps.executeQuery()) { return rs.next()?rs.getString(1):null; }
        }
    }

    public boolean isPublished(long songId) throws SQLException {
        try(Connection c=DB.getConnection(); PreparedStatement p=c.prepareStatement("SELECT id FROM songs WHERE id=? AND is_active=1 AND review_status='APPROVED'")) {
            p.setLong(1,songId);
            try(ResultSet rs=p.executeQuery()){return rs.next();}
        }
    }
    public boolean toggleFavorite(long userId,long songId) throws SQLException {
        try(Connection c=DB.getConnection()) {
            try(PreparedStatement del=c.prepareStatement("DELETE FROM favorites WHERE user_id=? AND song_id=?")) {
                del.setLong(1,userId); del.setLong(2,songId);
                if(del.executeUpdate()>0) return false;
            }
            try(PreparedStatement add=c.prepareStatement("INSERT IGNORE INTO favorites(user_id,song_id) SELECT ?,id FROM songs WHERE id=? AND is_active=1 AND review_status='APPROVED'")) {
                add.setLong(1,userId); add.setLong(2,songId); return add.executeUpdate()>0;
            }
        }
    }

    public boolean setFavorite(long userId,long songId,boolean liked) throws SQLException {
        String sql = liked
            ? "INSERT IGNORE INTO favorites(user_id,song_id) SELECT ?,id FROM songs WHERE id=? AND is_active=1 AND review_status='APPROVED'"
            : "DELETE FROM favorites WHERE user_id=? AND song_id=?";
        try(Connection c=DB.getConnection(); PreparedStatement p=c.prepareStatement(sql)) {
            p.setLong(1,userId);
            p.setLong(2,songId);
            p.executeUpdate();
            return liked && isPublished(songId);
        }
    }

    public void renamePlaylist(long userId,long id,String name) throws SQLException {
        try(Connection c=DB.getConnection(); PreparedStatement p=c.prepareStatement("UPDATE playlists SET name=? WHERE id=? AND user_id=?")) {
            p.setString(1,name.trim());p.setLong(2,id);p.setLong(3,userId);p.executeUpdate();
        }
    }
    public void deletePlaylist(long userId,long id) throws SQLException {
        try(Connection c=DB.getConnection(); PreparedStatement p=c.prepareStatement("DELETE FROM playlists WHERE id=? AND user_id=?")) {
            p.setLong(1,id);p.setLong(2,userId);p.executeUpdate();
        }
    }
    public List<Song> history(long userId) throws SQLException {
        return songs("SELECT s.* FROM listening_history h JOIN songs s ON s.id=h.song_id WHERE h.user_id=? AND s.is_active=1 AND s.review_status='APPROVED' ORDER BY h.played_at DESC LIMIT 50",userId);
    }
    public java.util.Map<String,Object> listeningStats(long userId) throws SQLException {
        java.util.Map<String,Object> result=new java.util.LinkedHashMap<>();
        result.put("topArtist","—");result.put("recentTrack","—");
        try(Connection c=DB.getConnection()) {
            String[] sql={
                "SELECT COUNT(*) FROM listening_history h JOIN songs s ON s.id=h.song_id WHERE h.user_id=? AND s.is_active=1 AND s.review_status='APPROVED'",
                "SELECT COUNT(*) FROM favorites f JOIN songs s ON s.id=f.song_id WHERE f.user_id=? AND s.is_active=1 AND s.review_status='APPROVED'",
                "SELECT COUNT(*) FROM playlists WHERE user_id=?"
            };
            String[] keys={"tracks","favorites","playlists"};
            for(int i=0;i<sql.length;i++) try(PreparedStatement p=c.prepareStatement(sql[i])) {
                p.setLong(1,userId);try(ResultSet r=p.executeQuery()){r.next();result.put(keys[i],r.getLong(1));}
            }
            try(PreparedStatement p=c.prepareStatement("SELECT s.artist,COUNT(*) AS n FROM listening_history h JOIN songs s ON s.id=h.song_id WHERE h.user_id=? AND s.is_active=1 AND s.review_status='APPROVED' GROUP BY s.artist ORDER BY n DESC,s.artist LIMIT 1")){
                p.setLong(1,userId);try(ResultSet r=p.executeQuery()){if(r.next())result.put("topArtist",r.getString(1));}
            }
            try(PreparedStatement p=c.prepareStatement("SELECT s.title FROM listening_history h JOIN songs s ON s.id=h.song_id WHERE h.user_id=? AND s.is_active=1 AND s.review_status='APPROVED' ORDER BY h.played_at DESC,s.id DESC LIMIT 1")){
                p.setLong(1,userId);try(ResultSet r=p.executeQuery()){if(r.next())result.put("recentTrack",r.getString(1));}
            }
        }
        return result;
    }


    // Public artist cards use the uploader account, while retaining the music credit.
    public List<java.util.Map<String,Object>> artistCards(long listenerId, String view) throws SQLException {
        String sql = "SELECT u.id,u.username,s.id AS song_id,s.artist AS credited_artist,s.cover_url AS cover," +
            "(SELECT COUNT(*) FROM artist_follows af WHERE af.artist_id=u.id) AS follower_count," +
            "EXISTS(SELECT 1 FROM artist_follows mine WHERE mine.artist_id=u.id AND mine.user_id=?) AS following," +
            "(SELECT COUNT(*) FROM songs t WHERE t.uploader_id=u.id AND t.is_active=1 AND t.review_status='APPROVED') AS track_count " +
            "FROM users u JOIN songs s ON s.id=(SELECT MAX(t.id) FROM songs t WHERE t.uploader_id=u.id AND t.is_active=1 AND t.review_status='APPROVED') " +
            "WHERE u.role='ARTIST' AND u.is_enabled=1 ";
        if ("following".equals(view)) sql += "AND EXISTS(SELECT 1 FROM artist_follows mine2 WHERE mine2.artist_id=u.id AND mine2.user_id=?) ";
        sql += "ORDER BY s.id DESC";
        if (!"all".equals(view) && !"following".equals(view)) sql += " LIMIT 6";
        try (Connection c=DB.getConnection(); PreparedStatement p=c.prepareStatement(sql)) {
            p.setLong(1,listenerId);
            if ("following".equals(view)) p.setLong(2,listenerId);
            try (ResultSet r=p.executeQuery()) {
                List<java.util.Map<String,Object>> result=new ArrayList<>();
                while(r.next()) result.add(artistRow(r));
                return result;
            }
        }
    }

    public java.util.Map<String,Object> artistForTrack(long songId,long listenerId) throws SQLException {
        String sql="SELECT u.id,u.username,s.id AS song_id,s.artist AS credited_artist,s.cover_url AS cover," +
            "(SELECT COUNT(*) FROM artist_follows af WHERE af.artist_id=u.id) AS follower_count," +
            "EXISTS(SELECT 1 FROM artist_follows mine WHERE mine.artist_id=u.id AND mine.user_id=?) AS following," +
            "(SELECT COUNT(*) FROM songs t WHERE t.uploader_id=u.id AND t.is_active=1 AND t.review_status='APPROVED') AS track_count " +
            "FROM songs s JOIN users u ON u.id=s.uploader_id WHERE s.id=? AND s.is_active=1 AND s.review_status='APPROVED' AND u.role='ARTIST' AND u.is_enabled=1";
        try(Connection c=DB.getConnection();PreparedStatement p=c.prepareStatement(sql)){
            p.setLong(1,listenerId);p.setLong(2,songId);
            try(ResultSet r=p.executeQuery()){return r.next()?artistRow(r):null;}
        }
    }

    public java.util.Map<String,Object> artistById(long artistId,long listenerId) throws SQLException {
        String sql="SELECT u.id,u.username,s.id AS song_id,s.artist AS credited_artist,s.cover_url AS cover," +
            "(SELECT COUNT(*) FROM artist_follows af WHERE af.artist_id=u.id) AS follower_count," +
            "EXISTS(SELECT 1 FROM artist_follows mine WHERE mine.artist_id=u.id AND mine.user_id=?) AS following," +
            "(SELECT COUNT(*) FROM songs t WHERE t.uploader_id=u.id AND t.is_active=1 AND t.review_status='APPROVED') AS track_count " +
            "FROM users u JOIN songs s ON s.id=(SELECT MAX(t.id) FROM songs t WHERE t.uploader_id=u.id AND t.is_active=1 AND t.review_status='APPROVED') WHERE u.id=? AND s.is_active=1 AND s.review_status='APPROVED' AND u.role='ARTIST' AND u.is_enabled=1";
        try(Connection c=DB.getConnection();PreparedStatement p=c.prepareStatement(sql)){
            p.setLong(1,listenerId);p.setLong(2,artistId);
            try(ResultSet r=p.executeQuery()){return r.next()?artistRow(r):null;}
        }
    }

    public List<Song> publishedTracksByArtist(long artistId) throws SQLException {
        return songs("SELECT s.* FROM songs s JOIN users u ON u.id=s.uploader_id WHERE u.id=? AND u.role='ARTIST' AND u.is_enabled=1 AND s.is_active=1 AND s.review_status='APPROVED' ORDER BY s.id DESC",artistId);
    }

    private java.util.Map<String,Object> artistRow(ResultSet r) throws SQLException {
        java.util.Map<String,Object> row=new java.util.LinkedHashMap<>();
        row.put("id",r.getLong("id"));row.put("username",r.getString("username"));
        row.put("song_id",r.getLong("song_id"));row.put("credited_artist",r.getString("credited_artist"));
        row.put("cover",r.getString("cover"));row.put("follower_count",r.getLong("follower_count"));
        row.put("following",r.getBoolean("following"));row.put("track_count",r.getLong("track_count"));
        return row;
    }

    public List<Song> followingTracks(long listenerId) throws SQLException {
        return songs("SELECT s.* FROM songs s JOIN artist_follows af ON af.artist_id=s.uploader_id JOIN users u ON u.id=s.uploader_id " +
            "WHERE af.user_id=? AND s.is_active=1 AND s.review_status='APPROVED' AND u.role='ARTIST' AND u.is_enabled=1 ORDER BY s.created_at DESC,s.id DESC LIMIT 6",listenerId);
    }

    public boolean setArtistFollow(long listenerId,long artistId,boolean follow) throws SQLException {
        try(Connection c=DB.getConnection()){
            try(PreparedStatement check=c.prepareStatement("SELECT id FROM users WHERE id=? AND role='ARTIST' AND is_enabled=1")){
                check.setLong(1,artistId);
                try(ResultSet r=check.executeQuery()){if(!r.next())return false;}
            }
            String sql=follow?"INSERT IGNORE INTO artist_follows(user_id,artist_id) VALUES(?,?)":"DELETE FROM artist_follows WHERE user_id=? AND artist_id=?";
            try(PreparedStatement p=c.prepareStatement(sql)){
                p.setLong(1,listenerId);p.setLong(2,artistId);p.executeUpdate();return true;
            }
        }
    }

    public List<Song> favoritesForStatus(long userId) throws SQLException { return favorites(userId); }
    private List<Song> songs(String sql,long userId) throws SQLException {
        List<Song> result=new ArrayList<>();
        try(Connection c=DB.getConnection(); PreparedStatement ps=c.prepareStatement(sql)) {
            ps.setLong(1,userId);
            try(ResultSet rs=ps.executeQuery()) { while(rs.next()) result.add(mapSong(rs)); }
        }
        return result;
    }

    private Song mapSong(ResultSet rs) throws SQLException {
        return new Song(rs.getLong("id"),rs.getString("title"),rs.getString("artist"),rs.getString("album"),
            rs.getString("genre"),rs.getInt("duration_seconds"),rs.getString("cover_url"),
            rs.getString("audio_url"),rs.getBoolean("is_active"));
    }
}

package com.melody.dao;

import com.melody.config.DB;
import java.sql.*;
import java.util.*;

public class StudioDAO {
    private List<Map<String,Object>> rows(String sql, Object... params) throws SQLException {
        List<Map<String,Object>> result = new ArrayList<>();
        try (Connection c=DB.getConnection(); PreparedStatement p=c.prepareStatement(sql)) {
            for(int i=0;i<params.length;i++) p.setObject(i+1,params[i]);
            try(ResultSet r=p.executeQuery()) {
                ResultSetMetaData m=r.getMetaData();
                while(r.next()) {
                    Map<String,Object> row=new LinkedHashMap<>();
                    for(int i=1;i<=m.getColumnCount();i++) row.put(m.getColumnLabel(i),r.getObject(i));
                    result.add(row);
                }
            }
        }
        return result;
    }
    private int update(String sql,Object... params) throws SQLException {
        try(Connection c=DB.getConnection(); PreparedStatement p=c.prepareStatement(sql)) {
            for(int i=0;i<params.length;i++) p.setObject(i+1,params[i]);
            return p.executeUpdate();
        }
    }
    public List<Map<String,Object>> publicAlbums() throws SQLException {
        return rows("SELECT album,artist,COUNT(*) AS track_count,MAX(cover_url) AS cover FROM songs WHERE is_active=1 AND review_status='APPROVED' AND album IS NOT NULL AND album<>'' GROUP BY album,artist ORDER BY album,artist");
    }
    public List<Map<String,Object>> genres(boolean publishedOnly) throws SQLException {
        return rows("SELECT genre,COUNT(*) AS track_count FROM songs WHERE genre IS NOT NULL AND genre<>'' "+(publishedOnly?"AND is_active=1 AND review_status='APPROVED' ":"")+"GROUP BY genre ORDER BY genre");
    }
    public List<Map<String,Object>> artistAlbums(long owner) throws SQLException {
        Map<String,Map<String,Object>> albums=new LinkedHashMap<>();
        for(Map<String,Object> track:artistSongs(owner)){
            String name=(String)track.get("album");
            if(name==null||name.isBlank())continue;
            Map<String,Object> album=albums.computeIfAbsent(name.toLowerCase(Locale.ROOT),key->{
                Map<String,Object> result=new LinkedHashMap<>();
                result.put("album",name);result.put("cover",track.get("cover_url"));
                result.put("tracks",new ArrayList<Map<String,Object>>());return result;
            });
            @SuppressWarnings("unchecked")
            List<Map<String,Object>> tracks=(List<Map<String,Object>>)album.get("tracks");
            tracks.add(track);album.put("track_count",tracks.size());
        }
        return new ArrayList<>(albums.values());
    }
    public boolean renameAlbum(long owner,String oldName,String newName) throws SQLException {
        return update("UPDATE songs SET album=?,review_status='PENDING',is_active=0,review_note=NULL WHERE uploader_id=? AND album=?",newName,owner,oldName)>0;
    }
    public List<Map<String,Object>> genresWithTracks() throws SQLException {
        List<Map<String,Object>> groups=genres(false);
        for(Map<String,Object> genre:groups) {
            var tracks=rows("SELECT id,title,artist,audio_url,review_status,review_note,is_active FROM songs WHERE genre=? ORDER BY title,id",genre.get("genre"));
            genre.put("tracks",tracks);
            genre.put("track_count",tracks.size());
        }
        var uncategorized=rows("SELECT id,title,artist,audio_url,review_status,review_note,is_active FROM songs WHERE genre IS NULL OR genre='' ORDER BY title,id");
        if(!uncategorized.isEmpty()){
            Map<String,Object> group=new LinkedHashMap<>();
            group.put("genre","");group.put("tracks",uncategorized);group.put("track_count",uncategorized.size());
            groups.add(group);
        }
        return groups;
    }
    public boolean genreExists(String genre) throws SQLException {
        return !rows("SELECT id FROM songs WHERE genre=? AND genre<>'' LIMIT 1",genre).isEmpty();
    }
    public boolean renameGenre(String oldName,String newName) throws SQLException {
        return update("UPDATE songs SET genre=? WHERE COALESCE(genre,'')=?",newName,oldName)>0;
    }
    public boolean changeGenre(long songId,String newGenre) throws SQLException {
        return update("UPDATE songs SET genre=? WHERE id=?",newGenre,songId)>0;
    }
    public List<Map<String,Object>> artistSongs(long artistId) throws SQLException {
        return rows("SELECT songs.*, CONCAT(FLOOR(duration_seconds/60), ':', LPAD(MOD(duration_seconds,60),2,'0')) AS duration_label FROM songs WHERE uploader_id=? ORDER BY id DESC",artistId);
    }
    private static final String ADMIN_SONG_COLUMNS="s.*,u.username AS uploader,(s.play_count+s.demo_play_count) AS display_plays,(s.demo_like_count+(SELECT COUNT(*) FROM favorites f WHERE f.song_id=s.id)) AS display_likes";
    public List<Map<String,Object>> allSongs() throws SQLException {
        return rows("SELECT "+ADMIN_SONG_COLUMNS+" FROM songs s LEFT JOIN users u ON u.id=s.uploader_id ORDER BY (s.review_status='PENDING') DESC,s.id DESC");
    }
    public List<Map<String,Object>> adminAlbums() throws SQLException {
        return rows("SELECT album,artist,COUNT(*) AS track_count,SUM(review_status='APPROVED' AND is_active=1) AS published,SUM(review_status='PENDING') AS pending,MAX(cover_url) AS cover FROM songs WHERE album IS NOT NULL AND album<>'' GROUP BY album,artist ORDER BY album,artist");
    }
    public List<Map<String,Object>> adminAlbumTracks(String album,String artist) throws SQLException {
        return rows("SELECT "+ADMIN_SONG_COLUMNS+" FROM songs s LEFT JOIN users u ON u.id=s.uploader_id WHERE s.album=? AND s.artist=? ORDER BY s.title,s.id",album,artist);
    }
    public boolean renameCatalogAlbum(String oldName,String artist,String newName) throws SQLException {
        return update("UPDATE songs SET album=? WHERE album=? AND artist=?",newName,oldName,artist)>0;
    }
    public Map<String,Object> accountById(long id) throws SQLException {
        var result=rows("SELECT id,username,email,role,is_enabled,lock_reason,created_at FROM users WHERE id=?",id);
        return result.isEmpty()?null:result.get(0);
    }
    public Map<String,Object> listenerActivity(long id) throws SQLException {
        return rows("SELECT (SELECT COUNT(*) FROM playlists WHERE user_id=?) AS playlists,(SELECT COUNT(*) FROM favorites WHERE user_id=?) AS likes,(SELECT COUNT(*) FROM listening_history WHERE user_id=?) AS history,(SELECT COUNT(*) FROM artist_follows WHERE user_id=?) AS following",id,id,id,id).get(0);
    }
    public List<Map<String,Object>> accounts() throws SQLException {
        return rows("SELECT id,username,email,role,is_enabled,lock_reason FROM users ORDER BY id DESC");
    }
    public Map<String,Object> releaseStats(long owner) throws SQLException {
        return rows("SELECT COUNT(*) AS total, COALESCE(SUM(review_status='APPROVED' AND is_active=1),0) AS published, COALESCE(SUM(review_status='PENDING'),0) AS pending, COALESCE(SUM(review_status='APPROVED' AND is_active=0),0) AS hidden, COALESCE(SUM(review_status='REJECTED' AND (review_note IS NULL OR review_note<>'Withdrawn by artist')),0) AS rejected, COALESCE(SUM(review_status='REJECTED' AND review_note='Withdrawn by artist'),0) AS withdrawn, COALESCE(SUM(play_count+demo_play_count),0) AS plays, COALESCE(SUM(demo_play_count>0 OR demo_like_count>0),0) AS demoTracks, (COALESCE(SUM(demo_like_count),0) + (SELECT COUNT(*) FROM favorites f JOIN songs t ON t.id=f.song_id WHERE t.uploader_id=?)) AS likes, (SELECT COUNT(*) FROM artist_follows WHERE artist_id=?) AS followers FROM songs WHERE uploader_id=?",owner,owner,owner).get(0);
    }
    public Map<String,Object> systemOverview() throws SQLException {
        Map<String,Object> result=new LinkedHashMap<>(rows("SELECT COUNT(*) AS total, COALESCE(SUM(review_status='APPROVED' AND is_active=1),0) AS published, COALESCE(SUM(review_status='PENDING'),0) AS pending, COALESCE(SUM(review_status='APPROVED' AND is_active=0),0) AS hidden, COALESCE(SUM(review_status='REJECTED' AND (review_note IS NULL OR review_note<>'Withdrawn by artist')),0) AS rejected, COALESCE(SUM(review_status='REJECTED' AND review_note='Withdrawn by artist'),0) AS withdrawn, COALESCE(SUM(play_count+demo_play_count),0) AS plays, COALESCE(SUM(demo_play_count>0 OR demo_like_count>0),0) AS demoTracks, (COALESCE(SUM(demo_like_count),0) + (SELECT COUNT(*) FROM favorites)) AS likes, (SELECT COUNT(*) FROM (SELECT album,artist FROM songs WHERE is_active=1 AND review_status='APPROVED' AND album IS NOT NULL AND album<>'' GROUP BY album,artist) AS published_albums) AS albums FROM songs").get(0));
        result.putAll(rows("SELECT COUNT(*) AS accounts, COALESCE(SUM(role='USER'),0) AS listeners, COALESCE(SUM(role='ARTIST'),0) AS artists, COALESCE(SUM(is_enabled=0),0) AS locked FROM users").get(0));
        return result;
    }
    public boolean enabled(long id) throws SQLException {
        return !rows("SELECT id FROM users WHERE id=? AND is_enabled=1",id).isEmpty();
    }
    public void submit(long owner,String artist,String title,String album,String genre,int duration,String cover,String audio) throws SQLException {
        update("INSERT INTO songs(uploader_id,artist,title,album,genre,duration_seconds,cover_url,audio_url,is_active,review_status) VALUES(?,?,?,?,?,?,?,?,0,'PENDING')",
            owner,artist,title,album,genre,duration,cover,audio);
    }
    public boolean edit(long owner,long id,String title,String album,String genre) throws SQLException {
        return update("UPDATE songs SET title=?,album=?,genre=?,is_active=0,review_status='PENDING',review_note=NULL WHERE id=? AND uploader_id=?",
            title,album,genre,id,owner)>0;
    }
    public boolean editMedia(long owner,long id,String title,String album,String genre,Integer duration,String cover,String audio) throws SQLException {
        return update("UPDATE songs SET title=?,album=?,genre=?,duration_seconds=COALESCE(?,duration_seconds),cover_url=COALESCE(?,cover_url),audio_url=COALESCE(?,audio_url),is_active=0,review_status='PENDING',review_note=NULL WHERE id=? AND uploader_id=?",
            title,album,genre,duration,cover,audio,id,owner)>0;
    }
    public boolean hide(long id,String note) throws SQLException {
        return update("UPDATE songs SET is_active=0,review_note=? WHERE id=? AND review_status='APPROVED' AND is_active=1",note,id)>0;
    }
    public boolean restore(long id) throws SQLException {
        return update("UPDATE songs SET is_active=1,review_note=NULL WHERE id=? AND review_status='APPROVED' AND is_active=0",id)>0;
    }
    public boolean deleteHidden(long id) throws SQLException {
        return update("DELETE FROM songs WHERE id=? AND is_active=0 AND review_status<>'PENDING'",id)>0;
    }
    public List<Map<String,Object>> workflowTracks(long owner) throws SQLException {
        String sql="SELECT id,title,CASE WHEN review_status='PENDING' THEN 'pending' WHEN review_status='REJECTED' AND review_note='Withdrawn by artist' THEN 'withdrawn' WHEN review_status='REJECTED' THEN 'rejected' WHEN is_active=1 THEN 'published' ELSE 'hidden' END AS state FROM songs";
        return owner>0?rows(sql+" WHERE uploader_id=? ORDER BY id",owner):rows(sql+" ORDER BY id");
    }
    public static String statsJson(Map<String,Object> stats,List<Map<String,Object>> tracks) {
        StringJoiner json=new StringJoiner(",","{","}");
        stats.forEach((key,value)->json.add("\""+key+"\":"+(value instanceof Number?value:0)));
        StringJoiner workflow=new StringJoiner(",","[","]");
        for(Map<String,Object> t:tracks)workflow.add("{\"id\":"+t.get("id")+",\"title\":"+quote(String.valueOf(t.get("title")))+",\"state\":"+quote(String.valueOf(t.get("state")))+"}");
        json.add("\"workflow\":"+workflow);
        return json.toString();
    }
    private static String quote(String value) {
        StringBuilder json=new StringBuilder("\"");
        for(char ch:value.toCharArray()){
            if(ch=='"'||ch=='\\')json.append('\\').append(ch);
            else if(ch<32)json.append(String.format("\\u%04x",(int)ch));
            else json.append(ch);
        }
        return json.append('"').toString();
    }
    public boolean deleteArtistSong(long owner,long id) throws SQLException {
        // Database foreign keys remove references from playlists, favorites and history.
        return update("DELETE FROM songs WHERE id=? AND uploader_id=?",id,owner)>0;
    }
    public boolean withdraw(long owner,long id) throws SQLException {
        return update("UPDATE songs SET is_active=0,review_status='REJECTED',review_note='Withdrawn by artist' WHERE id=? AND uploader_id=? AND review_status<>'REJECTED'",id,owner)>0;
    }
    public boolean review(long id,boolean approve,String note) throws SQLException {
        return update("UPDATE songs SET review_status=?,is_active=?,review_note=? WHERE id=? AND review_status='PENDING'",
            approve?"APPROVED":"REJECTED",approve,note,id)>0;
    }
    public boolean setEnabled(long id,boolean enabled,String reason) throws SQLException {
        return update("UPDATE users SET is_enabled=?,lock_reason=? WHERE id=? AND role<>'ADMIN' AND is_enabled<>?",enabled,enabled?null:reason,id,enabled)>0;
    }
    public boolean canReadMedia(String path,long userId,boolean admin) throws SQLException {
        return !rows("SELECT id FROM songs WHERE (audio_url=? OR cover_url=?) AND ((is_active=1 AND review_status='APPROVED') OR uploader_id=? OR ?=1)",path,path,userId,admin?1:0).isEmpty();
    }
    public boolean countPlay(long song) throws SQLException {
        return update("UPDATE songs SET play_count=play_count+1 WHERE id=? AND is_active=1 AND review_status='APPROVED'",song)>0;
    }
    public void record(long user,long song) throws SQLException {
        update("INSERT INTO listening_history(user_id,song_id) SELECT ?,id FROM songs WHERE id=? AND is_active=1 AND review_status='APPROVED' ON DUPLICATE KEY UPDATE played_at=CURRENT_TIMESTAMP",user,song);
    }
}

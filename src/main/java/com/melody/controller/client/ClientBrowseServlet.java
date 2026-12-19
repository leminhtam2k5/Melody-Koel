package com.melody.controller.client;

import com.melody.dao.LibraryDAO;
import com.melody.dao.SongDAO;
import com.melody.dao.StudioDAO;
import com.melody.model.Song;
import com.melody.model.User;
import com.melody.controller.shared.Pagination;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@WebServlet("/browse")
public class ClientBrowseServlet extends HttpServlet {
    private final StudioDAO catalog = new StudioDAO();
    private final SongDAO songs = new SongDAO();
    private final LibraryDAO library = new LibraryDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        try {
            String genre = request.getParameter("genre");
            String album = request.getParameter("album");
            String artist = request.getParameter("artist");
            List<Song> published = songs.search("");
            List<Song> discovery = new ArrayList<>();

            if (genre != null && !genre.isBlank()) {
                genre = genre.trim();
                discovery = songs.byGenre(genre);
                request.setAttribute("selectedGenre", genre);
                request.setAttribute("selectedFilter", genre);
            } else if (album != null && !album.isBlank() && artist != null && !artist.isBlank()) {
                discovery = songs.byAlbum(album, artist);
                request.setAttribute("selectedFilter", album + " — " + artist);
                request.setAttribute("selectedAlbum", album);
                request.setAttribute("selectedArtist", artist);
                if(!discovery.isEmpty())request.setAttribute("albumCover",discovery.get(0).getCoverUrl());
            } else if ("albums".equals(request.getParameter("view"))) {
                request.setAttribute("albumsOnly", true);
            } else if ("all".equals(request.getParameter("view"))) {
                discovery = published;
                request.setAttribute("allTracks", true);
                request.setAttribute("selectedFilter", "All tracks");
            } else {
                // Represent different genres, then fill the mix with recent tracks.
                Set<String> genresSeen = new HashSet<>();
                Set<Long> selectedIds = new HashSet<>();
                for (Song song : published) {
                    if (discovery.size() == 8) break;
                    String songGenre = song.getGenre();
                    if (songGenre != null && !songGenre.isBlank() && genresSeen.add(songGenre)) {
                        discovery.add(song);
                        selectedIds.add(song.getId());
                    }
                }
                for (Song song : published) {
                    if (discovery.size() == 8) break;
                    if (selectedIds.add(song.getId())) discovery.add(song);
                }
            }
            if(request.getAttribute("selectedFilter")!=null){
                if(discovery.size()>12)request.setAttribute("fullQueue",discovery);
                Pagination.apply(request,"discovery",discovery,12);
            } else request.setAttribute("discovery",discovery);
            request.setAttribute("trackCount", published.size());
            var albums=catalog.publicAlbums();
            if(Boolean.TRUE.equals(request.getAttribute("albumsOnly"))) Pagination.apply(request,"albums",albums,12);
            else request.setAttribute("albums",albums.stream().limit(12).toList());
            request.setAttribute("genres", catalog.genres(true));
            HttpSession session = request.getSession(false);
            if (session != null && session.getAttribute("authUSER") instanceof User user) {
                request.setAttribute("playlists", library.playlists(user.getId()));
            }
            request.getRequestDispatcher("/WEB-INF/views/client/ClientBrowse.jsp").forward(request, response);
        } catch (java.sql.SQLException ex) {
            throw new ServletException("Unable to load the music catalog.", ex);
        }
    }
}

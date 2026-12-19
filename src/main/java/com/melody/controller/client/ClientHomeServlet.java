package com.melody.controller.client;

import com.melody.dao.LibraryDAO;
import com.melody.dao.SongDAO;
import com.melody.model.Song;
import com.melody.model.User;
import com.melody.controller.shared.Pagination;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.UUID;

@WebServlet(urlPatterns={"/home","/user","/track","/artist-profile","/charts"})
public class ClientHomeServlet extends HttpServlet {
    private final SongDAO songs = new SongDAO();
    private final LibraryDAO library = new LibraryDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        try {
            HttpSession session=req.getSession(false);
            User user=session!=null && session.getAttribute("authUSER") instanceof User u ? u : null;
            long listenerId=user==null?0:user.getId();
            if (user!=null) {
                if(session.getAttribute("followCsrf")==null) session.setAttribute("followCsrf",UUID.randomUUID().toString());
                req.setAttribute("followCsrf",session.getAttribute("followCsrf"));
                req.setAttribute("playlists",library.playlists(listenerId));
            }
            if ("/charts".equals(req.getServletPath())) {
                var topCharts=songs.topCharts(30);
                req.setAttribute("topCharts",topCharts);
                req.setAttribute("chartDemo",topCharts.stream().anyMatch(Song::isDemoEngagement));
                req.getRequestDispatcher("/WEB-INF/views/client/ClientCharts.jsp").forward(req,resp);
                return;
            }
            if ("/artist-profile".equals(req.getServletPath())) {
                long id;
                try {id=Long.parseLong(req.getParameter("id"));}catch(NumberFormatException ex){resp.sendError(400);return;}
                if(id<=0){resp.sendError(400);return;}
                var publisher=library.artistById(id,listenerId);
                if(publisher==null){resp.sendError(404);return;}
                req.setAttribute("publisher",publisher);
                req.setAttribute("artistProfileId",id);
                Pagination.apply(req,"songs",library.publishedTracksByArtist(id),12);
                req.getRequestDispatcher("/WEB-INF/views/client/ClientArtist.jsp").forward(req,resp);return;
            }
            if ("/track".equals(req.getServletPath())) {
                long id;
                try { id=Long.parseLong(req.getParameter("id")); }
                catch(NumberFormatException ex){resp.sendError(400);return;}
                if(id<=0){resp.sendError(400);return;}
                if("follow".equals(req.getParameter("format"))) {
                    var publisher=library.artistForTrack(id,listenerId);
                    resp.setHeader("Cache-Control","no-store");
                    resp.setContentType("application/json");
                    resp.setCharacterEncoding("UTF-8");
                    if(publisher==null){resp.getWriter().write("{\"available\":false}");return;}
                    String csrf=user==null?"":String.valueOf(session.getAttribute("followCsrf"));
                    resp.getWriter().write("{\"available\":true,\"artistId\":\""+publisher.get("id")+
                        "\",\"following\":"+Boolean.TRUE.equals(publisher.get("following"))+
                        ",\"signedIn\":"+(user!=null)+",\"csrf\":\""+csrf+"\"}");
                    return;
                }
                Song song=songs.publishedById(id);
                if(song==null){resp.sendError(404);return;}
                req.setAttribute("song",song);
                req.setAttribute("publisher",library.artistForTrack(id,listenerId));
                req.setAttribute("trackReturnId",id);
                req.getRequestDispatcher("/WEB-INF/views/client/ClientTrack.jsp").forward(req,resp);
                return;
            }
            String genre=req.getParameter("genre");
            if (genre!=null && !genre.isBlank()) {
                genre=genre.trim();
                req.setAttribute("selectedGenre",genre);
                Pagination.apply(req,"songs",songs.byGenre(genre),12);
            } else {
                req.setAttribute("songs",songs.featured().stream().limit(6).toList());
                var topCharts=songs.topCharts(10);
                req.setAttribute("topCharts",topCharts);
                req.setAttribute("chartDemo",topCharts.stream().anyMatch(Song::isDemoEngagement));
                String view=req.getParameter("artists");
                if(!"all".equals(view) && !"following".equals(view)) view="suggested";
                if("following".equals(view) && user==null) view="suggested";
                req.setAttribute("artistView",view);
                Pagination.apply(req,"artistCards",library.artistCards(listenerId,view),12);
                if(user!=null) {
                    req.setAttribute("recentTracks",library.history(listenerId).stream().limit(1).toList());
                    req.setAttribute("followingTracks",library.followingTracks(listenerId));
                }
            }
            req.setAttribute("featuredSong",songs.mostPopular());
            req.getRequestDispatcher("/WEB-INF/views/client/ClientHome.jsp").forward(req,resp);
        } catch (Exception ex) {
            throw new ServletException("Unable to load the music library.",ex);
        }
    }
}

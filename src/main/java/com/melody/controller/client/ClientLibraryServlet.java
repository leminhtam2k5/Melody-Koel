package com.melody.controller.client;

import com.melody.dao.LibraryDAO;
import com.melody.dao.UserDAO;
import com.melody.model.User;
import com.melody.controller.shared.Pagination;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;

@WebServlet({"/library/*","/profile","/stats","/settings"})
public class ClientLibraryServlet extends HttpServlet {
    private final LibraryDAO library=new LibraryDAO();
    private final UserDAO users=new UserDAO();

    @Override protected void doGet(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        User user=(User)req.getSession().getAttribute("authUSER");
        String path="/library".equals(req.getServletPath())?req.getPathInfo():req.getServletPath();
        try {
            if("/profile".equals(path)||"/stats".equals(path)||"/settings".equals(path)) {
                if("/library".equals(req.getServletPath())){String query=req.getQueryString();resp.sendRedirect(req.getContextPath()+path+(query==null?"":"?"+query));return;}
                renderAccount(req,resp,user,path);
                return;
            }
            if("/history".equals(path)) {
                req.setAttribute("pageTitle","Recently Played");
                req.setAttribute("viewType","songs");
                Pagination.apply(req,"songs",library.history(user.getId()),12);
            } else if("/liked-ids".equals(path)) {
                resp.setHeader("Cache-Control","no-store");
                resp.setContentType("application/json");
                resp.getWriter().write(library.favoritesForStatus(user.getId()).stream().map(s->Long.toString(s.getId())).collect(java.util.stream.Collectors.joining(",","[","]")));
                return;
            } else if("/favorites".equals(path)) {
                req.setAttribute("pageTitle","Liked Songs");
                req.setAttribute("viewType","songs");
                Pagination.apply(req,"songs",library.favorites(user.getId()),12);
            } else if("/playlist".equals(path)) {
                long id=number(req.getParameter("id"));
                String name=library.playlistName(user.getId(),id);
                if(name==null) { resp.sendError(HttpServletResponse.SC_NOT_FOUND); return; }
                req.setAttribute("pageTitle",name);
                req.setAttribute("viewType","songs");
                req.setAttribute("playlistId",id);
                var playlistSongs=library.playlistSongs(user.getId(),id);
                if(playlistSongs.size()>12)req.setAttribute("fullQueue",playlistSongs);
                Pagination.apply(req,"songs",playlistSongs,12);
            } else if(path==null || "/".equals(path) || "/playlists".equals(path)) {
                if ("json".equals(req.getParameter("format"))) {
                    resp.setHeader("Cache-Control","no-store");
                    resp.setContentType("application/json");
                    resp.setCharacterEncoding("UTF-8");
                    var json = new StringBuilder("[");
                    for (var playlist : library.playlists(user.getId())) {
                        if (json.length() > 1) json.append(",");
                        json.append("{\"id\":").append(jsonString(Long.toString(playlist.getId())))
                            .append(",\"name\":").append(jsonString(playlist.getName()))
                            .append(",\"songCount\":").append(playlist.getSongCount()).append("}");
                    }
                    resp.getWriter().write(json.append("]").toString());
                    return;
                }
                req.setAttribute("pageTitle","Your Playlists");
                req.setAttribute("viewType","playlists");
                Pagination.apply(req,"playlists",library.playlists(user.getId()),12);
            } else {
                resp.sendError(404);
                return;
            }
            req.getRequestDispatcher("/WEB-INF/views/client/ClientLibrary.jsp").forward(req,resp);
        } catch(Exception ex) { throw new ServletException("Unable to load your library.",ex); }
    }

    @Override protected void doPost(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        req.setCharacterEncoding("UTF-8");
        User user=(User)req.getSession().getAttribute("authUSER");
        String path="/library".equals(req.getServletPath())?req.getPathInfo():req.getServletPath();
        try {
            if("/profile".equals(path)) {
                HttpSession session=req.getSession();
                Object token=session.getAttribute("profileCsrf");
                if(token==null || !token.equals(req.getParameter("csrf"))) {resp.sendError(403);return;}
                String name=req.getParameter("username");
                String current=req.getParameter("currentPassword");
                String next=req.getParameter("newPassword");
                String confirm=req.getParameter("confirmPassword");
                name=name==null?"":name.trim();
                next=next==null?"":next;
                if(name.length()<2||name.length()>80) req.setAttribute("error","Enter a name of 2–80 characters.");
                else if(!next.isEmpty()&&(next.length()<6||next.length()>128||!next.equals(confirm))) req.setAttribute("error","New passwords must match and contain 6–128 characters.");
                else if(!next.isEmpty()&&(current==null||current.length()>128)) req.setAttribute("error","Enter your current password.");
                else {
                    User updated=users.updateListener(user.getId(),name,current,next);
                    if(updated!=null) {
                        session.setAttribute("authUSER",updated);
                        session.removeAttribute("profileCsrf");
                        resp.sendRedirect(req.getContextPath()+"/profile?updated=1");
                        return;
                    }
                    req.setAttribute("error","Current password is incorrect or the account is unavailable.");
                }
                renderAccount(req,resp,user,path);
                return;
            }
            if("/follow".equals(path)||"/unfollow".equals(path)) {
                Object token=req.getSession().getAttribute("followCsrf");
                if(token==null||!token.equals(req.getParameter("csrf"))){resp.sendError(403);return;}
                long artistId=number(req.getParameter("artistId"));
                if(artistId<=0||!library.setArtistFollow(user.getId(),artistId,"/follow".equals(path))){resp.sendError(404);return;}
                if("json".equals(req.getParameter("format"))) {
                    resp.setContentType("application/json");
                    resp.setCharacterEncoding("UTF-8");
                    resp.getWriter().write("{\"success\":true,\"following\":"+("/follow".equals(path))+"}");
                    return;
                }
                long trackId=number(req.getParameter("trackId"));
                String view=req.getParameter("artistView");
                long artistProfileId=number(req.getParameter("artistProfileId"));
                String next=artistProfileId>0?"/artist-profile?id="+artistProfileId:trackId>0?"/track?id="+trackId:"/home";
                if(artistProfileId<=0 && trackId<=0 && ("all".equals(view)||"following".equals(view)))next+="?artists="+view;
                resp.sendRedirect(req.getContextPath()+next);
                return;
            }
            if("/favorite".equals(path)) {
                long songId=number(req.getParameter("songId"));
                if(songId<=0 || !library.isPublished(songId)){resp.sendError(404);return;}
                String desired=req.getParameter("liked");
                if(desired!=null && !"true".equals(desired) && !"false".equals(desired)){resp.sendError(400);return;}
                boolean liked=desired==null ? library.toggleFavorite(user.getId(),songId)
                    : library.setFavorite(user.getId(),songId,Boolean.parseBoolean(desired));
                resp.setContentType("application/json");
                resp.setCharacterEncoding("UTF-8");
                resp.getWriter().write("{\"success\":true,\"liked\":"+liked+"}");
                return;
            }
            if("/played".equals(path)) {
                long songId=number(req.getParameter("songId"));
                if(songId<=0 || !library.isPublished(songId)){resp.sendError(404);return;}
                var studio=new com.melody.dao.StudioDAO();
                if("true".equals(req.getParameter("countPlay"))) {
                    if(!studio.countPlay(songId)){resp.sendError(404);return;}
                } else {
                    studio.record(user.getId(),songId);
                }
                resp.setStatus(204); return;
            }
            if("/rename".equals(path)||"/delete".equals(path)) {
                long id=number(req.getParameter("playlistId"));
                if(library.playlistName(user.getId(),id)==null){resp.sendError(404);return;}
                if("/delete".equals(path)) library.deletePlaylist(user.getId(),id);
                else {
                    String name=req.getParameter("name");
                    if(name==null||name.isBlank()||name.length()>80){resp.sendError(400);return;}
                    library.renamePlaylist(user.getId(),id,name);
                }
                resp.sendRedirect(req.getContextPath()+"/library/playlists?notice="+("/delete".equals(path)?"deleted":"renamed"));return;
            }
            if("/create".equals(path)) {
                String name=req.getParameter("name");
                if(name==null || name.isBlank() || name.length()>80){resp.sendError(400);return;}
                if ("json".equals(req.getParameter("format"))) {
                    long songId=number(req.getParameter("songId"));
                    if(songId<=0||!library.isPublished(songId)){resp.sendError(400);return;}
                    long playlistId=library.createPlaylistWithSong(user.getId(),name,songId);
                    if(playlistId<=0){resp.sendError(409,"This track is no longer available.");return;}
                    resp.setContentType("application/json");
                    resp.setCharacterEncoding("UTF-8");
                    resp.getWriter().write("{\"success\":true,\"playlistId\":"+jsonString(Long.toString(playlistId))+"}");
                    return;
                }
                library.createPlaylist(user.getId(),name);
                resp.sendRedirect(req.getContextPath()+"/library/playlists?notice=created");
                return;
            }
            if("/add".equals(path)) {
                long playlistId=number(req.getParameter("playlistId"));
                long songId=number(req.getParameter("songId"));
                if(library.playlistName(user.getId(),playlistId)==null){resp.sendError(404);return;}
                if(songId<=0 || !library.isPublished(songId)){resp.sendError(400);return;}
                boolean added=library.addSong(user.getId(),playlistId,songId);
                // The persistent player can save without leaving the current page.
                if ("json".equals(req.getParameter("format"))) {
                    resp.setContentType("application/json");
                    resp.setCharacterEncoding("UTF-8");
                    resp.getWriter().write("{\"success\":true,\"added\":"+added+"}");
                    return;
                }
                resp.sendRedirect(req.getContextPath()+"/library/playlist?id="+playlistId+"&notice="+(added?"added":"duplicate"));
                return;
            }
            if("/remove".equals(path)) {
                long playlistId=number(req.getParameter("playlistId"));
                if(library.playlistName(user.getId(),playlistId)==null){resp.sendError(404);return;}
                library.removeSong(user.getId(),playlistId,number(req.getParameter("songId")));
                resp.sendRedirect(req.getContextPath()+"/library/playlist?id="+playlistId+"&notice=removed");
                return;
            }
            resp.sendError(HttpServletResponse.SC_NOT_FOUND);
        } catch(Exception ex) { throw new ServletException("Unable to update your library.",ex); }
    }

    private void renderAccount(HttpServletRequest req,HttpServletResponse resp,User user,String path) throws Exception {
        resp.setHeader("Cache-Control","no-store");
        req.setAttribute("accountPage",path.substring(1));
        if("/profile".equals(path)) {
            HttpSession session=req.getSession();
            if(session.getAttribute("profileCsrf")==null) session.setAttribute("profileCsrf",java.util.UUID.randomUUID().toString());
            req.setAttribute("profileCsrf",session.getAttribute("profileCsrf"));
        } else if("/stats".equals(path)) {
            req.setAttribute("stats",library.listeningStats(user.getId()));
        }
        req.getRequestDispatcher("/WEB-INF/views/client/ClientAccount.jsp").forward(req,resp);
    }

    private String jsonString(String value) {
        StringBuilder json=new StringBuilder("\"");
        for (int i=0;i<value.length();i++) {
            char ch=value.charAt(i);
            switch(ch) {
                case '"' -> json.append("\\\"");
                case '\\' -> json.append("\\\\");
                default -> {
                    if(ch<32) json.append(String.format("\\u%04x",(int)ch));
                    else json.append(ch);
                }
            }
        }
        return json.append('"').toString();
    }

    private long number(String value) {
        try { return Long.parseLong(value); } catch(Exception ex) { return -1L; }
    }
}

package com.melody.controller.admin;
import com.melody.dao.StudioDAO;
import com.melody.controller.shared.Pagination;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;

@WebServlet({"/admin/workflow","/admin/reviews","/admin/genres","/admin/accounts","/admin/albums"})
public class AdminReviewServlet extends HttpServlet {
    private final StudioDAO dao=new StudioDAO();
    @Override protected void doGet(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        try {
            String route=req.getServletPath();
            if("/admin/workflow".equals(route)){
                resp.sendRedirect(req.getContextPath()+"/admin/reviews");
                return;
            }
            req.setAttribute("stats",dao.systemOverview());
            switch(route){
                case "/admin/accounts" -> {
                    req.setAttribute("section","accounts");
                    HttpSession accountSession=req.getSession();
                    if(accountSession.getAttribute("adminAccountsCsrf")==null)accountSession.setAttribute("adminAccountsCsrf",java.util.UUID.randomUUID().toString());
                    req.setAttribute("adminAccountsCsrf",accountSession.getAttribute("adminAccountsCsrf"));
                    String accountId=req.getParameter("id");
                    if(accountId!=null){
                        long id;
                        try{id=Long.parseLong(accountId);}catch(NumberFormatException e){resp.sendError(400);return;}
                        var account=dao.accountById(id);
                        if(account==null){resp.sendError(404,"Account not found.");return;}
                        req.setAttribute("account",account);
                        if("ARTIST".equals(account.get("role"))){
                            req.setAttribute("accountStats",dao.releaseStats(id));
                            Pagination.apply(req,"artistTracks",dao.artistSongs(id),10);
                        }else if("USER".equals(account.get("role")))req.setAttribute("accountStats",dao.listenerActivity(id));
                        req.getRequestDispatcher("/WEB-INF/views/admin/AdminAccountDetail.jsp").forward(req,resp);return;
                    }
                    String role=req.getParameter("role"), q=req.getParameter("q");
                    var accounts=dao.accounts().stream().filter(a->Pagination.equalsFilter(a.get("role"),role) &&
                        (Pagination.contains(a.get("username"),q)||Pagination.contains(a.get("email"),q))).toList();
                    Pagination.apply(req,"accounts",accounts,10);
                }
                case "/admin/albums" -> {
                    req.setAttribute("section","albums");
                    var albums=dao.adminAlbums();
                    String album=req.getParameter("album"),artist=req.getParameter("artist"),q=req.getParameter("q");
                    if(album!=null || artist!=null){
                        if(album==null||album.isBlank()||artist==null||artist.isBlank()){resp.sendError(400);return;}
                        var selected=albums.stream().filter(a->album.equalsIgnoreCase(String.valueOf(a.get("album")))&&artist.equalsIgnoreCase(String.valueOf(a.get("artist")))).findFirst().orElse(null);
                        if(selected==null){resp.sendError(404,"Album not found.");return;}
                        req.setAttribute("selectedAlbum",selected);
                        Pagination.apply(req,"albumTracks",dao.adminAlbumTracks(album,artist),10);
                        HttpSession session=req.getSession();
                        if(session.getAttribute("adminAlbumCsrf")==null)session.setAttribute("adminAlbumCsrf",java.util.UUID.randomUUID().toString());
                        req.setAttribute("adminAlbumCsrf",session.getAttribute("adminAlbumCsrf"));
                    }else{
                        Pagination.apply(req,"albums",albums.stream().filter(a->Pagination.contains(a.get("album"),q)||Pagination.contains(a.get("artist"),q)).toList(),12);
                    }
                    req.getRequestDispatcher("/WEB-INF/views/admin/AdminAlbums.jsp").forward(req,resp);return;
                }
                case "/admin/genres" -> {
                    req.setAttribute("section","genres");
                    var genreGroups=dao.genresWithTracks();
                    req.setAttribute("genreChoices",genreGroups);
                    String genre=req.getParameter("genre");
                    var filtered=genreGroups.stream().filter(g->Pagination.equalsFilter(g.get("genre"),genre)).toList();
                    Pagination.apply(req,"genres",filtered,8);
                    req.setAttribute("namedGenreCount",genreGroups.stream().filter(g->!"".equals(g.get("genre"))).count());
                    HttpSession session=req.getSession();
                    if(session.getAttribute("adminGenreCsrf")==null)session.setAttribute("adminGenreCsrf",java.util.UUID.randomUUID().toString());
                    req.setAttribute("adminGenreCsrf",session.getAttribute("adminGenreCsrf"));
                }
                default -> {
                    req.setAttribute("section","reviews");
                    boolean all="all".equals(req.getParameter("view"));
                    req.setAttribute("allReviews",all);
                    var tracks=dao.allSongs();
                    Pagination.apply(req,"tracks",all?tracks:tracks.stream().filter(t->"PENDING".equals(t.get("review_status"))).toList(),10);
                }
            }
            req.getRequestDispatcher("/WEB-INF/views/admin/AdminReview.jsp").forward(req,resp);
        } catch(Exception e) { throw new ServletException(e); }
    }
    private static String encode(String value){
        return java.net.URLEncoder.encode(value,java.nio.charset.StandardCharsets.UTF_8);
    }
    @Override protected void doPost(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        req.setCharacterEncoding("UTF-8");
        try {
            String action=req.getParameter("action"),note=req.getParameter("note");
            String route=req.getServletPath();
            boolean legacy="/admin/workflow".equals(route);
            if("/admin/albums".equals(route)){
                if(!"renameAlbum".equals(action)){resp.sendError(400);return;}
                Object token=req.getSession().getAttribute("adminAlbumCsrf");
                if(token==null||!token.equals(req.getParameter("csrf"))){resp.sendError(403);return;}
                String album=req.getParameter("album"),artist=req.getParameter("artist"),newName=req.getParameter("newName");
                if(album==null||album.isBlank()||album.length()>180||artist==null||artist.isBlank()||artist.length()>180||newName==null||newName.isBlank()||newName.trim().length()>180){resp.sendError(400,"Enter a valid album name.");return;}
                newName=newName.trim();
                if(!album.equalsIgnoreCase(newName)&&!dao.adminAlbumTracks(newName,artist).isEmpty()){resp.sendError(409,"This artist already has an album with that name.");return;}
                if(!album.equals(newName)&&!dao.renameCatalogAlbum(album,artist,newName)){resp.sendError(404,"Album not found.");return;}
                resp.sendRedirect(req.getContextPath()+"/admin/albums?album="+encode(newName)+"&artist="+encode(artist)+"&notice=renamed");return;
            }
            if("renameGenre".equals(action)||"mergeGenre".equals(action)||"changeGenre".equals(action)){
                if(!legacy && !"/admin/genres".equals(route)){resp.sendError(400);return;}
                Object token=req.getSession().getAttribute("adminGenreCsrf");
                if(token==null||!token.equals(req.getParameter("csrf"))){resp.sendError(403);return;}
                String newName=req.getParameter("newName");
                if(newName==null||newName.isBlank()||newName.length()>80){resp.sendError(400,"Enter a genre name.");return;}
                newName=newName.trim();
                if(!"renameGenre".equals(action)&&!dao.genreExists(newName)){
                    resp.sendError(409,"The destination genre no longer exists.");return;
                }
                if("changeGenre".equals(action)){
                    long songId=Long.parseLong(req.getParameter("id"));
                    if(!dao.changeGenre(songId,newName)){resp.sendError(404,"Track not found.");return;}
                }else{
                    String oldName=req.getParameter("oldName");
                    if(oldName==null||oldName.length()>80){resp.sendError(400);return;}
                    if(!dao.renameGenre(oldName,newName)){resp.sendError(404,"Genre not found.");return;}
                }
                String notice="changeGenre".equals(action)?"trackGenre":"mergeGenre".equals(action)?"mergedGenre":"genre";
                resp.sendRedirect(req.getContextPath()+"/admin/genres?notice="+notice+"&genre="+java.net.URLEncoder.encode(newName,java.nio.charset.StandardCharsets.UTF_8));return;
            }
            long id=Long.parseLong(req.getParameter("id"));
            note=note==null?"":note.trim();
            if(note.length()>500){resp.sendError(400,"Reason or review note must be at most 500 characters.");return;}
            if("reject".equals(action)&&(note.isBlank()||"Withdrawn by artist".equals(note))){resp.sendError(400,"Explain why you are rejecting this track.");return;}
            boolean ok;
            if(("approve".equals(action)||"reject".equals(action)) && (legacy||"/admin/reviews".equals(route))) ok=dao.review(id,"approve".equals(action),note.isBlank()?null:note);
            else if(("lock".equals(action)||"unlock".equals(action)) && (legacy||"/admin/accounts".equals(route))) {
                Object token=req.getSession().getAttribute("adminAccountsCsrf");
                if(token==null||!token.equals(req.getParameter("csrf"))){resp.sendError(403);return;}
                if("lock".equals(action)&&note.isBlank()){resp.sendError(400,"Enter the reason for locking this account.");return;}
                if(!dao.setEnabled(id,"unlock".equals(action),note)){resp.sendError(409,"The account cannot be updated.");return;}
                resp.sendRedirect(req.getContextPath()+"/admin/accounts?"+("1".equals(req.getParameter("returnDetail"))?"id="+id+"&":"")+"notice="+action);return;
            }
            else {resp.sendError(400);return;}
            if(!ok){resp.sendError(409,"This submission is no longer awaiting review, or the account is unavailable.");return;}
            // Keep redirects relative to the application so HTTPS proxy requests stay on HTTPS.
            resp.sendRedirect(req.getContextPath()+route+(legacy?"":"?notice="+action));
        } catch(NumberFormatException e) {resp.sendError(400);}
        catch(Exception e) {throw new ServletException(e);}
    }
}

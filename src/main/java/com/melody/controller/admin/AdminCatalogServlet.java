package com.melody.controller.admin;

import com.melody.dao.SongDAO;
import com.melody.dao.StudioDAO;
import com.melody.controller.shared.Pagination;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.net.URI;
import java.sql.SQLException;
import java.util.Comparator;
import java.util.Map;

@WebServlet({"/admin/*","/admin/catalog-management","/admin/dashboard"})
public class AdminCatalogServlet extends HttpServlet {
    private final SongDAO songs=new SongDAO();
    private final StudioDAO studio=new StudioDAO();

    @Override protected void doGet(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        try {
            if(!catalog(req,resp)) return;
            boolean dashboard="/admin/dashboard".equals(req.getServletPath());
            if(!dashboard && !"/admin/catalog-management".equals(req.getServletPath()) && !"stats".equals(req.getParameter("format"))){
                String query=req.getParameter("new")!=null?null:req.getQueryString();
                resp.sendRedirect(req.getContextPath()+"/admin/catalog-management"+(query==null?"":"?"+query));return;
            }
            var stats=studio.systemOverview();
            if("stats".equals(req.getParameter("format"))){
                resp.setContentType("application/json;charset=UTF-8");
                resp.setHeader("Cache-Control","no-store");
                resp.getWriter().write(StudioDAO.statsJson(stats,studio.workflowTracks(0)));return;
            }
            if(dashboard){
                req.setAttribute("section","dashboard");
                req.setAttribute("stats",stats);
                req.setAttribute("topTracks",studio.allSongs().stream().filter(t->"published".equals(trackState(t)))
                    .sorted(Comparator.comparingLong((Map<String,Object> t)->metric(t,"display_plays")).reversed()).limit(5).toList());
                req.getRequestDispatcher("/WEB-INF/views/admin/AdminDashboard.jsp").forward(req,resp);return;
            }
            if(req.getSession().getAttribute("adminCatalogCsrf")==null)req.getSession().setAttribute("adminCatalogCsrf",java.util.UUID.randomUUID().toString());
            req.setAttribute("adminCatalogCsrf",req.getSession().getAttribute("adminCatalogCsrf"));
            String edit=req.getParameter("edit");
            if(edit==null&&req.getParameter("new")!=null){resp.sendRedirect(req.getContextPath()+"/admin/catalog-management");return;}
            var catalog=studio.allSongs();
            if(edit!=null){
                var song=songs.findForAdmin(number(edit));
                if(song==null){resp.sendError(404,"Track not found.");return;}
                req.setAttribute("editSong",song);
                req.setAttribute("editStatus",catalog.stream().filter(t->((Number)t.get("id")).longValue()==song.getId()).findFirst().orElse(null));
            }
            if(edit==null){
                String genre=req.getParameter("genre"), q=req.getParameter("q"), status=req.getParameter("status"), sort=req.getParameter("sort");
                req.setAttribute("genreOptions",catalog.stream().map(t->t.get("genre")).filter(java.util.Objects::nonNull).map(Object::toString).filter(g->!g.isBlank()).distinct().sorted(String.CASE_INSENSITIVE_ORDER).toList());
                var filtered=catalog.stream().filter(t->Pagination.equalsFilter(t.get("genre"),genre) &&
                    Pagination.equalsFilter(trackState(t),status) &&
                    (Pagination.contains(t.get("title"),q)||Pagination.contains(t.get("artist"),q)||Pagination.contains(t.get("album"),q)))
                    .sorted(catalogOrder(sort)).toList();
                Pagination.apply(req,"songs",filtered,10);
            } else req.setAttribute("songs",catalog);
            req.setAttribute("stats",stats);
            req.getRequestDispatcher("/WEB-INF/views/admin/AdminCatalog.jsp").forward(req,resp);
        } catch(Exception ex) { throw new ServletException("Unable to load the admin catalog.",ex); }
    }

    @Override protected void doPost(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        req.setCharacterEncoding("UTF-8");
        String action=req.getParameter("action");
        try {
            if(!catalog(req,resp))return;
            if("/admin/dashboard".equals(req.getServletPath())){resp.sendError(405);return;}
            long id=number(req.getParameter("id"));
            if("hide".equals(action)||"delete".equals(action)){
                String note=value(req,"note");
                if(note.length()>500){resp.sendError(400,"Note must be at most 500 characters.");return;}
                if(!studio.hide(id,note.isEmpty()?"Hidden by administrator.":note)){resp.sendError(409,"Only a published track can be hidden.");return;}
            } else if("unhide".equals(action)||"purge".equals(action)){
                Object token=req.getSession().getAttribute("adminCatalogCsrf");
                if(token==null||!token.equals(req.getParameter("csrf"))){resp.sendError(403);return;}
                boolean ok="unhide".equals(action)?studio.restore(id):studio.deleteHidden(id);
                if(!ok){resp.sendError(409,"Track is not eligible for this action.");return;}
            } else if("create".equals(action)){
                resp.sendError(403,"Only artists can submit new tracks.");return;
            } else if("update".equals(action)){
                String title=value(req,"title"), artist=value(req,"artist"), album=value(req,"album"), genre=value(req,"genre");
                String cover=value(req,"coverUrl"), audio=value(req,"audioUrl");
                int duration=Integer.parseInt(req.getParameter("duration"));
                if(title.isBlank()||title.length()>180||artist.isBlank()||artist.length()>180||album.length()>180||
                   genre.length()>80||duration<0||cover.length()>600||audio.length()>1000||
                   (!cover.isEmpty()&&!mediaUrl(req,cover))||!mediaUrl(req,audio)){
                    resp.sendError(400,"Enter valid track details and HTTP(S) or Melody media URLs.");return;
                }
                if(!songs.update(id,title,artist,album,genre,duration,cover,audio)){
                    resp.sendError(404,"Track not found.");return;
                }
            } else {
                resp.sendError(400,"Unknown catalog action.");return;
            }
            resp.sendRedirect(req.getContextPath()+"/admin/catalog-management?notice="+action);
        } catch(IllegalArgumentException ex) {
            resp.sendError(400,"Enter a valid duration and media URL.");
        } catch(SQLException ex) {
            if(ex.getErrorCode()==1062)resp.sendError(409,"This title already exists for the artist.");
            else throw new ServletException("Unable to save the song. Check the form and database.",ex);
        } catch(Exception ex) { throw new ServletException("Unable to save the song. Check the form and database.",ex); }
    }

    private static long metric(Map<String,Object> track,String column) {
        return track.get(column) instanceof Number n?n.longValue():0;
    }
    private static String trackState(Map<String,Object> track) {
        String status=String.valueOf(track.get("review_status"));
        if("PENDING".equals(status))return "pending";
        if("REJECTED".equals(status))return "Withdrawn by artist".equals(track.get("review_note"))?"withdrawn":"rejected";
        Object active=track.get("is_active");
        return Boolean.TRUE.equals(active)||(active instanceof Number n&&n.intValue()!=0)?"published":"hidden";
    }
    private static Comparator<Map<String,Object>> catalogOrder(String sort) {
        Comparator<Map<String,Object>> newest=Comparator.comparing((Map<String,Object> t)->String.valueOf(t.get("created_at")))
            .thenComparingLong(t->metric(t,"id")).reversed();
        if("oldest".equals(sort))return newest.reversed();
        if("plays".equals(sort))return Comparator.comparingLong((Map<String,Object> t)->metric(t,"display_plays")).reversed().thenComparing(newest);
        if("likes".equals(sort))return Comparator.comparingLong((Map<String,Object> t)->metric(t,"display_likes")).reversed().thenComparing(newest);
        return newest;
    }

    private boolean catalog(HttpServletRequest req,HttpServletResponse resp) throws IOException {
        if(req.getPathInfo()==null || "/".equals(req.getPathInfo()))return true;
        resp.sendError(404);
        return false;
    }

    private boolean mediaUrl(HttpServletRequest req,String value) {
        if(value.isBlank()) return false;
        URI uri=URI.create(value);
        if(uri.getHost()!=null) return ("https".equalsIgnoreCase(uri.getScheme())||"http".equalsIgnoreCase(uri.getScheme()));
        if(uri.isAbsolute()||uri.getRawAuthority()!=null||uri.getRawPath()==null)return false;
        String path=uri.normalize().getRawPath();
        return path.startsWith(req.getContextPath()+"/media/") || path.startsWith(req.getContextPath()+"/assets/images/");
    }

    private String value(HttpServletRequest req,String key) {
        String value=req.getParameter(key);
        return value==null?"":value.trim();
    }
    private long number(String value) {
        try { return Long.parseLong(value); } catch(Exception ex) { return -1L; }
    }
}

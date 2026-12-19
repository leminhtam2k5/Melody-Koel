package com.melody.controller.artist;
import com.melody.dao.StudioDAO;
import com.melody.model.User;
import com.melody.controller.shared.Pagination;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;

@WebServlet({"/artist","/artist/my-releases","/artist/my-albums","/artist/releases","/artist/albums"})
public class ArtistStudioServlet extends HttpServlet {
    private final StudioDAO dao=new StudioDAO();
    @Override protected void doGet(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        User user=(User)req.getSession().getAttribute("authARTIST");
        try {
            var stats=dao.releaseStats(user.getId());
            if("stats".equals(req.getParameter("format"))){
                resp.setContentType("application/json;charset=UTF-8");
                resp.setHeader("Cache-Control","no-store");
                resp.getWriter().write(StudioDAO.statsJson(stats,dao.workflowTracks(user.getId())));return;
            }
            req.setAttribute("stats",stats);
            HttpSession session=req.getSession();
            if(session.getAttribute("artistDeleteCsrf")==null) session.setAttribute("artistDeleteCsrf",java.util.UUID.randomUUID().toString());
            req.setAttribute("artistDeleteCsrf",session.getAttribute("artistDeleteCsrf"));
            String edit=req.getParameter("edit");
            if(java.util.Set.of("/artist","/artist/releases","/artist/albums").contains(req.getServletPath())){
                String tab="/artist/albums".equals(req.getServletPath())?"albums":"/artist/releases".equals(req.getServletPath())?"releases":req.getParameter("tab");
                if(tab==null)tab="releases";
                if(!java.util.Set.of("releases","upload","albums").contains(tab)){resp.sendError(400);return;}
                StringBuilder target=new StringBuilder(req.getContextPath()+"/artist/"+("upload".equals(tab)?"upload-music":"my-"+tab));
                String separator="?";
                if(edit!=null){target.append(separator).append("edit=").append(java.net.URLEncoder.encode(edit,java.nio.charset.StandardCharsets.UTF_8));separator="&";}
                for(String flag:java.util.List.of("uploaded","resubmitted","deleted")){
                    if("1".equals(req.getParameter(flag))){target.append(separator).append(flag).append("=1");separator="&";}
                }
                resp.sendRedirect(target.toString());return;
            }
            String tab=req.getServletPath().endsWith("/my-albums")?"albums":"releases";
            if(edit!=null && !"releases".equals(tab)){resp.sendError(400);return;}
            req.setAttribute("artistTab",tab);
            if("releases".equals(tab)){
                var tracks=dao.artistSongs(user.getId());
                if(edit!=null){
                    long editId;
                    try {editId=Long.parseLong(edit);}catch(NumberFormatException ex){resp.sendError(400);return;}
                    boolean owned=tracks.stream().anyMatch(t -> t.get("id") instanceof Number n && n.longValue()==editId);
                    if(!owned){resp.sendError(404,"Track not found.");return;}
                    req.setAttribute("editId",editId);
                }
                if(edit!=null) req.setAttribute("tracks",tracks);
                else Pagination.apply(req,"tracks",tracks,10);

            }
            if("albums".equals(tab)) Pagination.apply(req,"albums",dao.artistAlbums(user.getId()),8);
            req.getRequestDispatcher("/WEB-INF/views/artist/ArtistStudio.jsp").forward(req,resp);
        } catch(Exception e) { throw new ServletException(e); }
    }
    @Override protected void doPost(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        req.setCharacterEncoding("UTF-8");
        User user=(User)req.getSession().getAttribute("authARTIST");
        try {
            String action=req.getParameter("action");
            if("renameAlbum".equals(action)) {
                String oldName=req.getParameter("oldName"),newName=req.getParameter("newName");
                if(oldName==null || newName==null || newName.isBlank() || newName.length()>180){resp.sendError(400);return;}
                if(!dao.renameAlbum(user.getId(),oldName,newName.trim())){resp.sendError(404);return;}
                resp.sendRedirect(req.getContextPath()+"/artist/my-albums");return;
            }
            long id=Long.parseLong(req.getParameter("id"));
            boolean ok;
            if("delete".equals(action)) {
                Object token=req.getSession().getAttribute("artistDeleteCsrf");
                if(token==null || !token.equals(req.getParameter("csrf"))){resp.sendError(403);return;}
                if(!dao.deleteArtistSong(user.getId(),id)){resp.sendError(404);return;}
                resp.sendRedirect(req.getContextPath()+"/artist/my-releases?deleted=1");return;
            }
            if("withdraw".equals(action)) ok=dao.withdraw(user.getId(),id);
            else if("edit".equals(action)) {
                String title=req.getParameter("title"),album=req.getParameter("album"),genre=req.getParameter("genre");
                if(title==null || title.isBlank() || title.length()>180 || album==null || album.length()>180 || genre==null || genre.length()>80) {
                    resp.sendError(400,"Invalid track information"); return;
                }
                ok=dao.edit(user.getId(),id,title.trim(),album.trim(),genre.trim());
            } else { resp.sendError(400); return; }
            if(!ok) { resp.sendError(404); return; }
            resp.sendRedirect(req.getContextPath()+"/artist/my-releases");
        } catch(NumberFormatException e) { resp.sendError(400,"Enter a valid track."); }
        catch(java.sql.SQLException e) {
            if(e.getErrorCode()==1062)resp.sendError(409,"You already have a track with this title.");
            else throw new ServletException("Unable to update this release.",e);
        }
        catch(Exception e) { throw new ServletException(e); }
    }
}

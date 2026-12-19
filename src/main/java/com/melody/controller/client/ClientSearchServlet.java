package com.melody.controller.client;

import com.melody.dao.LibraryDAO;
import com.melody.dao.SongDAO;
import com.melody.model.User;
import com.melody.controller.shared.Pagination;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;

@WebServlet("/search")
public class ClientSearchServlet extends HttpServlet {
    private final SongDAO songs=new SongDAO();
    private final LibraryDAO library=new LibraryDAO();

    @Override protected void doGet(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        try {
            String q=req.getParameter("q");
            String album=req.getParameter("album"),artist=req.getParameter("artist"),genre=req.getParameter("genre");
            if(album!=null && artist!=null) {
                req.setAttribute("query",album+" — "+artist);
                Pagination.apply(req,"songs",songs.byAlbum(album,artist),12);
            } else if(genre!=null) {
                req.setAttribute("query",genre);
                Pagination.apply(req,"songs",songs.byGenre(genre),12);
            } else {
                req.setAttribute("query",q==null?"":q);
                Pagination.apply(req,"songs",songs.search(q),12);
            }
            HttpSession session=req.getSession(false);
            if(session!=null && session.getAttribute("authUSER") instanceof User user)
                req.setAttribute("playlists",library.playlists(user.getId()));
            req.getRequestDispatcher("/WEB-INF/views/client/ClientSearch.jsp").forward(req,resp);
        } catch(Exception ex) { throw new ServletException("Search failed.",ex); }
    }
}
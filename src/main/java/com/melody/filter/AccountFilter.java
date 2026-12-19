package com.melody.filter;
import com.melody.model.User;
import com.melody.dao.StudioDAO;
import jakarta.servlet.*;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.*;
import java.io.IOException;

@WebFilter(urlPatterns={"/home","/charts","/user","/track","/artist-profile","/profile","/settings","/stats","/search","/browse","/library/*","/artist/*","/admin/*","/media/*"})
public class AccountFilter implements Filter {
    @Override public void doFilter(ServletRequest request,ServletResponse response,FilterChain chain) throws IOException,ServletException {
        HttpServletRequest req=(HttpServletRequest)request;
        HttpServletResponse resp=(HttpServletResponse)response;
        HttpSession session=req.getSession(false);
        String path=req.getServletPath();
        String role=path.equals("/artist")||path.startsWith("/artist/")?"ARTIST":path.equals("/admin")||path.startsWith("/admin/")?"ADMIN":"USER";
        if(path.equals("/media")) {
            String portal=req.getParameter("portal");
            role="artist".equals(portal)?"ARTIST":"admin".equals(portal)?"ADMIN":"USER";
        }
        String key="auth"+role;
        if(session!=null && session.getAttribute(key) instanceof User user) {
            try {
                if(!new StudioDAO().enabled(user.getId())) {
                    String login=user.isAdmin()?"/admin/login":user.isArtist()?"/artist/login":"/user/login";
                    session.removeAttribute(key);
                    if("USER".equals(role)) session.removeAttribute("profileCsrf");
                session.removeAttribute("staffProfileCsrf"+role);
                    if("ARTIST".equals(role)) session.removeAttribute("artistDeleteCsrf");
                    if(path.equals("/media")) {resp.sendError(404);return;}
                    resp.sendRedirect(req.getContextPath()+login); return;
                }
            } catch(java.sql.SQLException e) { throw new ServletException(e); }
        }
        chain.doFilter(request,response);
    }
}

package com.melody.filter;
import com.melody.model.User;
import jakarta.servlet.*;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.*;
import java.io.IOException;

@WebFilter("/artist/*")
public class ArtistFilter implements Filter {
    @Override public void doFilter(ServletRequest request,ServletResponse response,FilterChain chain) throws IOException,ServletException {
        HttpServletRequest req=(HttpServletRequest)request;
        HttpServletResponse resp=(HttpServletResponse)response;
        if(java.util.Set.of("/artist/login","/artist/register","/artist/logout").contains(req.getServletPath())) {chain.doFilter(request,response);return;}
        HttpSession session=req.getSession(false);
        Object account=session==null?null:session.getAttribute("authARTIST");
        if(!(account instanceof User user)) {
            resp.sendRedirect(req.getContextPath()+"/artist/login"); return;
        }
        if(!user.isArtist()) { resp.sendError(403); return; }
        chain.doFilter(request,response);
    }
}

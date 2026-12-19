package com.melody.filter;

import com.melody.model.User;
import jakarta.servlet.*;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.*;
import java.io.IOException;

@WebFilter({"/library/*","/profile","/settings","/stats"})
public class AuthFilter implements Filter {
    @Override public void doFilter(ServletRequest request,ServletResponse response,FilterChain chain) throws IOException,ServletException {
        HttpServletRequest req=(HttpServletRequest)request;
        HttpServletResponse resp=(HttpServletResponse)response;
        HttpSession session=req.getSession(false);
        if(session==null || !(session.getAttribute("authUSER") instanceof User)) {
            resp.sendRedirect(req.getContextPath()+"/user/login");
            return;
        }
        User user=(User)session.getAttribute("authUSER");
        if(!"USER".equalsIgnoreCase(user.getRole())) {resp.sendError(403,"Listener account required.");return;}
        chain.doFilter(request,response);
    }
}
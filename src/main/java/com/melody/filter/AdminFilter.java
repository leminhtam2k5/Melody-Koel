package com.melody.filter;

import com.melody.model.User;
import jakarta.servlet.*;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.*;
import java.io.IOException;

@WebFilter("/admin/*")
public class AdminFilter implements Filter {
    @Override public void doFilter(ServletRequest request,ServletResponse response,FilterChain chain) throws IOException,ServletException {
        HttpServletRequest req=(HttpServletRequest)request;
        HttpServletResponse resp=(HttpServletResponse)response;
        if("/admin/login".equals(req.getServletPath()) || "/admin/logout".equals(req.getServletPath())) {chain.doFilter(request,response);return;}
        HttpSession session=req.getSession(false);
        Object value=session==null?null:session.getAttribute("authADMIN");
        if(!(value instanceof User user)) {
            resp.sendRedirect(req.getContextPath()+"/admin/login");
            return;
        }
        if(!user.isAdmin()) {
            resp.sendError(HttpServletResponse.SC_FORBIDDEN,"Administrator access required.");
            return;
        }
        chain.doFilter(request,response);
    }
}
package com.melody.filter;

import com.melody.model.User;
import jakarta.servlet.*;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.*;
import java.io.IOException;

// Public catalog is available to guests. Staff sessions stay in their own portal.
@WebFilter(urlPatterns={"/home","/user","/search","/browse"})
public class ClientFilter implements Filter {
    @Override public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req=(HttpServletRequest)request;
        HttpServletResponse resp=(HttpServletResponse)response;
        // Staff sign-ins do not redirect the public listener portal.
        chain.doFilter(request,response);
    }
}

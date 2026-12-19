package com.melody.controller.shared;

import com.melody.dao.UserDAO;
import com.melody.model.User;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.sql.SQLException;

@WebServlet(urlPatterns={"/auth/*","/user/login","/user/register","/user/logout","/artist/login","/artist/register","/artist/logout","/admin/login","/admin/logout"})
public class SharedAuthServlet extends HttpServlet {
    private final UserDAO users = new UserDAO();

    // The requested portal determines the allowed role, never a form parameter.
    private String role(HttpServletRequest req) {
        String route = req.getServletPath();
        if (route.startsWith("/admin/")) return "ADMIN";
        if (route.startsWith("/artist/")) return "ARTIST";
        return "USER";
    }
    private String action(HttpServletRequest req) {
        String route = req.getServletPath();
        if ("/auth".equals(route)) return req.getPathInfo();
        return route.substring(route.lastIndexOf('/'));
    }
    private String portal(String role) {
        return "/" + role.toLowerCase(java.util.Locale.ROOT);
    }
    private String view(String role, boolean register) {
        String folder = "USER".equals(role) ? "client" : role.toLowerCase(java.util.Locale.ROOT);
        String prefix = switch (role) { case "ADMIN" -> "Admin"; case "ARTIST" -> "Artist"; default -> "Client"; };
        return folder + "/" + prefix + (register ? "Register.jsp" : "Login.jsp");
    }
    private boolean matches(User user, String role) {
        return user != null && role.equalsIgnoreCase(user.getRole());
    }
    private void render(HttpServletRequest req, HttpServletResponse resp, String role, boolean register)
            throws ServletException, IOException {
        resp.setHeader("Cache-Control","no-store");
        req.getRequestDispatcher("/WEB-INF/views/" + view(role,register)).forward(req,resp);
    }
    @Override protected void doGet(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        String role=role(req), action=action(req);
        if("/logout".equals(action)) {
            HttpSession session=req.getSession(false);
            if(session!=null) {
                session.removeAttribute("auth"+role);
                if("USER".equals(role)) session.removeAttribute("profileCsrf");
                session.removeAttribute("staffProfileCsrf"+role);
                if("ARTIST".equals(role)) session.removeAttribute("artistDeleteCsrf");
            }
            resp.sendRedirect(req.getContextPath()+portal(role)+"/login");
            return;
        }
        if("/login".equals(action)) {
            render(req,resp,role,false);
        } else if("/register".equals(action) && !"ADMIN".equals(role)) {
            render(req,resp,role,true);
        } else resp.sendError(404);
    }
    @Override protected void doPost(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        req.setCharacterEncoding("UTF-8");
        String role=role(req), action=action(req);
        boolean register="/register".equals(action);
        if(!"/login".equals(action) && !(register && !"ADMIN".equals(role))) {
            resp.sendError(404); return;
        }
        try {
            String email=value(req,"email");
            if(!register) email=switch(email.toUpperCase(java.util.Locale.ROOT)) {
                case "CLIENTTEST" -> "user@melody.local";
                case "ARTISTTEST" -> "artist@melody.local";
                case "ADMINTEST" -> "admin@melody.local";
                default -> email;
            };
            if(!register && email.toUpperCase(java.util.Locale.ROOT).matches("ARTISTTEST[1-9][0-9]*")) email=email.toLowerCase(java.util.Locale.ROOT)+"@melody.local";
            String password=req.getParameter("password");
            if(password==null) password="";
            if(register) {
                String username=value(req,"username");
                if(username.length()<2 || username.length()>80 || email.length()<5 || email.length()>160 || !email.contains("@") || password.length()<6 || password.length()>128) {
                    req.setAttribute("error","Enter a valid name, email and password (6–128 characters).");
                    render(req,resp,role,true);return;
                }
                users.register(username,email,password,role);
            }
            UserDAO.LoginResult login=users.authenticate(email,password);
            User user=login==null?null:login.user();
            if(!matches(user,role)) {
                req.setAttribute("error","Invalid credentials for this portal. Please use the correct account type.");
                render(req,resp,role,register);return;
            }
            if(!login.enabled()){
                // Correct credentials and correct portal: show the suspension reason, never create an authenticated session.
                String reason=login.lockReason();
                req.setAttribute("accountLocked",true);
                String supportEmail=System.getenv().getOrDefault("MELODY_SUPPORT_EMAIL","23T1020465@husc.edu.vn");
                if(supportEmail!=null && supportEmail.matches("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}")) req.setAttribute("supportEmail",supportEmail);
                req.setAttribute("lockReason",reason==null||reason.isBlank()?"No reason was recorded.":reason);
                resp.setStatus(HttpServletResponse.SC_FORBIDDEN);
                render(req,resp,role,false);return;
            }
            HttpSession session=req.getSession(true);
            req.changeSessionId();
            session.removeAttribute("authUser"); // retire the pre-upgrade shared account slot
            session.setAttribute("auth"+role,user);
            if("USER".equals(role)) session.removeAttribute("profileCsrf");
                session.removeAttribute("staffProfileCsrf"+role);
            if("ARTIST".equals(role)) session.removeAttribute("artistDeleteCsrf");
            resp.sendRedirect(req.getContextPath()+switch(role){case "ADMIN" -> "/admin/catalog-management"; case "ARTIST" -> "/artist/my-releases"; default -> "/home";});
        } catch(SQLException ex) {
            req.setAttribute("error",ex.getErrorCode()==1062?"That email is already registered.":"Unable to access the database. Check XAMPP MySQL.");
            render(req,resp,role,register);
        }
    }
    private String value(HttpServletRequest req,String name) {
        String value=req.getParameter(name);
        return value==null?"":value.trim();
    }
}

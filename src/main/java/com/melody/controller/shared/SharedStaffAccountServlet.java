package com.melody.controller.shared;

import com.melody.dao.UserDAO;
import com.melody.model.User;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.UUID;

@WebServlet({"/artist/profile","/artist/settings","/artist/stats","/admin/profile","/admin/settings","/admin/overview"})
public class SharedStaffAccountServlet extends HttpServlet {
    private final UserDAO users=new UserDAO();
    private String role(HttpServletRequest req){return req.getServletPath().startsWith("/admin/")?"ADMIN":"ARTIST";}
    private User account(HttpServletRequest req,String role){
        HttpSession s=req.getSession(false);
        Object value=s==null?null:s.getAttribute("auth"+role);
        return value instanceof User u && role.equals(u.getRole())?u:null;
    }
    private String base(String role){return "/"+role.toLowerCase(java.util.Locale.ROOT);}
    private void render(HttpServletRequest req,HttpServletResponse resp,User user,String role) throws Exception {
        resp.setHeader("Cache-Control","no-store");
        req.setAttribute("staffUser",user);
        req.setAttribute("staffRole",role);
        req.setAttribute("staffBase",base(role));
        req.setAttribute("staffPage",req.getServletPath().endsWith("/settings")?"settings":"profile");
        HttpSession session=req.getSession();
        String key="staffProfileCsrf"+role;
        if(session.getAttribute(key)==null)session.setAttribute(key,UUID.randomUUID().toString());
        req.setAttribute("staffCsrf",session.getAttribute(key));
        req.getRequestDispatcher("/WEB-INF/views/shared/SharedStaffAccount.jsp").forward(req,resp);
    }
    @Override protected void doGet(HttpServletRequest req,HttpServletResponse resp)throws ServletException,IOException {
        String role=role(req);User user=account(req,role);
        if(user==null){resp.sendRedirect(req.getContextPath()+base(role)+"/login");return;}
        if(!req.getServletPath().endsWith("/profile")&&!req.getServletPath().endsWith("/settings")){
            resp.sendRedirect(req.getContextPath()+base(role)+("ADMIN".equals(role)?"/catalog-management":"/my-releases"));
            return;
        }
        try{render(req,resp,user,role);}catch(Exception e){throw new ServletException(e);}
    }
    @Override protected void doPost(HttpServletRequest req,HttpServletResponse resp)throws ServletException,IOException {
        req.setCharacterEncoding("UTF-8");
        String role=role(req);User user=account(req,role);
        if(user==null){resp.sendRedirect(req.getContextPath()+base(role)+"/login");return;}
        if(!req.getServletPath().endsWith("/profile")){resp.sendError(405);return;}
        HttpSession session=req.getSession();
        String key="staffProfileCsrf"+role;
        Object token=session.getAttribute(key);
        if(token==null||!token.equals(req.getParameter("csrf"))){resp.sendError(403);return;}
        String name=req.getParameter("username"),current=req.getParameter("currentPassword"),next=req.getParameter("newPassword"),confirm=req.getParameter("confirmPassword");
        name=name==null?"":name.trim();next=next==null?"":next;
        try {
            if(name.length()<2||name.length()>80)req.setAttribute("error","Enter a name of 2–80 characters.");
            else if(!next.isEmpty()&&(next.length()<6||next.length()>128||!next.equals(confirm)))req.setAttribute("error","New passwords must match and contain 6–128 characters.");
            else if(!next.isEmpty()&&(current==null||current.isEmpty()||current.length()>128))req.setAttribute("error","Enter your current password.");
            else {
                User updated=users.updateProfile(user.getId(),role,name,current,next);
                if(updated!=null){
                    session.setAttribute("auth"+role,updated);session.removeAttribute(key);
                    resp.sendRedirect(req.getContextPath()+base(role)+"/profile?updated=1");return;
                }
                req.setAttribute("error","Current password is incorrect or the account is unavailable.");
            }
            render(req,resp,user,role);
        }catch(Exception e){throw new ServletException(e);}
    }
}

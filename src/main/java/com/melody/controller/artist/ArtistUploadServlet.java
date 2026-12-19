package com.melody.controller.artist;
import com.melody.dao.StudioDAO;
import com.melody.model.User;
import com.melody.util.MediaStore;
import com.melody.util.Mp3File;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.*;
import jakarta.servlet.http.*;
import java.io.*;
import java.nio.file.*;
import java.util.UUID;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;

@WebServlet({"/artist/upload-music","/artist/upload"})
@MultipartConfig(maxFileSize=30*1024*1024,maxRequestSize=36*1024*1024)
public class ArtistUploadServlet extends HttpServlet {
    @Override protected void doGet(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        if("/artist/upload".equals(req.getServletPath())){resp.sendRedirect(req.getContextPath()+"/artist/upload-music");return;}
        req.setAttribute("artistTab","upload");
        req.getRequestDispatcher("/WEB-INF/views/artist/ArtistStudio.jsp").forward(req,resp);
    }
    @Override protected void doPost(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        req.setCharacterEncoding("UTF-8");
        User user=(User)req.getSession().getAttribute("authARTIST");
        Path audioPath=null,coverPath=null;
        boolean saved=false;
        try {
            boolean editing="edit".equals(req.getParameter("action"));
            long editId=-1;
            StudioDAO dao=new StudioDAO();
            if(editing){
                Object token=req.getSession().getAttribute("artistDeleteCsrf");
                if(token==null||!token.equals(req.getParameter("csrf"))){resp.sendError(403);return;}
                editId=Long.parseLong(req.getParameter("id"));
                final long selected=editId;
                if(dao.artistSongs(user.getId()).stream().noneMatch(t->((Number)t.get("id")).longValue()==selected)){resp.sendError(404);return;}
            }
            String title=field(req,"title",180,true),album=field(req,"album",180,false),genre=field(req,"genre",80,false);
            Integer duration=null; // Derived on the server, never trusted from form data.
            Part audio=req.getPart("audio"),cover=req.getPart("cover");
            boolean replacing=audio!=null && audio.getSize()>0;
            if(!editing||replacing){
                if(audio==null || audio.getSize()<4 || audio.getSubmittedFileName()==null || !audio.getSubmittedFileName().toLowerCase(java.util.Locale.ROOT).endsWith(".mp3")) throw new IllegalArgumentException("Choose a valid MP3 file");
            }
            Path root=MediaStore.directory();
            String audioUrl=null;
            if(replacing){
                String audioName=UUID.randomUUID()+".mp3";
                audioPath=root.resolve(audioName);
                try(InputStream in=audio.getInputStream()) { Files.copy(in,audioPath); }
                duration=Mp3File.durationSeconds(audioPath);
                audioUrl=req.getContextPath()+"/media/"+audioName;
            }
            String coverUrl=editing?null:req.getContextPath()+"/assets/images/default-cover.svg";
            if(cover!=null && cover.getSize()>0) {
                if(cover.getSize()>5*1024*1024) throw new IllegalArgumentException("Cover must be at most 5 MB");
                BufferedImage img;
                try(InputStream in=cover.getInputStream()) {img=ImageIO.read(in);}
                if(img==null || img.getWidth()>4096 || img.getHeight()>4096) throw new IllegalArgumentException("Invalid cover image");
                String name=UUID.randomUUID()+".png";
                coverPath=root.resolve(name);
                if(!ImageIO.write(img,"png",coverPath.toFile())) throw new IOException("Unable to write cover");
                coverUrl=req.getContextPath()+"/media/"+name;
            }
            if(editing){
                if(!dao.editMedia(user.getId(),editId,title,album,genre,duration,coverUrl,audioUrl)){resp.sendError(404);return;}
            }else dao.submit(user.getId(),user.getUsername(),title,album,genre,duration,coverUrl,audioUrl);
            saved=true;
            resp.sendRedirect(req.getContextPath()+"/artist/my-releases?"+(editing?"resubmitted=1":"uploaded=1"));
        } catch(IllegalArgumentException | IllegalStateException e) {
            resp.sendError(400,"Invalid upload. Check the title, MP3 recording and image size.");
        } catch(java.sql.SQLException e) {
            if(e.getErrorCode()==1062) resp.sendError(409,"You already have a track with this title.");
            else throw new ServletException(e);
        } finally {
            if(!saved) {
                if(audioPath!=null) Files.deleteIfExists(audioPath);
                if(coverPath!=null) Files.deleteIfExists(coverPath);
            }
        }
    }
    private String field(HttpServletRequest req,String name,int max,boolean required) {
        String value=req.getParameter(name);
        value=value==null?"":value.trim();
        if(value.length()>max || (required && value.isEmpty())) throw new IllegalArgumentException();
        return value;
    }
}

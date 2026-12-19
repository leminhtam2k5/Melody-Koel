package com.melody.controller.shared;
import com.melody.dao.StudioDAO;
import com.melody.model.User;
import com.melody.model.Song;
import com.melody.util.MediaStore;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;
import java.io.*;
import java.nio.file.*;

@WebServlet("/media/*")
public class SharedMediaServlet extends HttpServlet {
    @Override protected void doGet(HttpServletRequest req,HttpServletResponse resp) throws ServletException,IOException {
        String path=req.getPathInfo();
        if(path==null || !path.matches("/[0-9a-f-]{36}\\.(mp3|png)")) {resp.sendError(404);return;}
        HttpSession session=req.getSession(false);
        String portal=req.getParameter("portal");
        String key="artist".equals(portal)?"authARTIST":"admin".equals(portal)?"authADMIN":"authUSER";
        User user=session==null?null:(User)session.getAttribute(key);
        try {
            if(!new StudioDAO().canReadMedia(req.getContextPath()+"/media"+path,user==null?-1:user.getId(),user!=null&&user.isAdmin())) {resp.sendError(404);return;}
        } catch(java.sql.SQLException e){throw new ServletException(e);}
        Path file=MediaStore.directory().resolve(path.substring(1));
        if(!Files.isRegularFile(file)||Files.size(file)==0) {
            int sample=Song.localDemoNumber("/media"+path);
            if(sample==0)resp.sendError(404);
            else resp.sendRedirect("https://www.soundhelix.com/examples/mp3/SoundHelix-Song-"+sample+".mp3");
            return;
        }
        long size=Files.size(file),start=0,end=size-1;
        String range=req.getHeader("Range");
        resp.setContentType(path.endsWith(".mp3")?"audio/mpeg":"image/png");
        resp.setHeader("X-Content-Type-Options","nosniff");
        resp.setHeader("Cache-Control","private, no-cache");
        resp.setHeader("Accept-Ranges","bytes");
        if(range!=null) {
            try {
                if(!range.matches("bytes=([0-9]+-[0-9]*|-[0-9]+)")) throw new IllegalArgumentException();
                String[] parts=range.substring(6).split("-",-1);
                if(parts[0].isEmpty()) {long count=Long.parseLong(parts[1]);if(count<=0)throw new IllegalArgumentException();start=Math.max(0,size-count);}
                else {start=Long.parseLong(parts[0]);if(!parts[1].isEmpty())end=Math.min(end,Long.parseLong(parts[1]));}
                if(start>=size || end<start)throw new IllegalArgumentException();
                resp.setStatus(206);resp.setHeader("Content-Range","bytes "+start+"-"+end+"/"+size);
            } catch(IllegalArgumentException e) {resp.setHeader("Content-Range","bytes */"+size);resp.setStatus(416);return;}
        }
        long remaining=end-start+1;
        resp.setContentLengthLong(remaining);
        try(RandomAccessFile in=new RandomAccessFile(file.toFile(),"r")){
            in.seek(start);byte[] buffer=new byte[16384];
            OutputStream out=resp.getOutputStream();
            while(remaining>0) {int n=in.read(buffer,0,(int)Math.min(buffer.length,remaining));if(n<0)break;out.write(buffer,0,n);remaining-=n;}
        }
    }
}

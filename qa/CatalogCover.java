import java.awt.*;
import java.awt.image.BufferedImage;
import java.nio.file.*;
import javax.imageio.ImageIO;
public class CatalogCover {
    public static void main(String[] args) throws Exception {
        Path root=Path.of(args[0]),in=root.resolve("qa/catalog-stage/photos"),out=root.resolve("catalog-media");
        String[][] data={
          {"woodward","The Beautiful Machine","Josh Woodward","#D7B58C","1"},
          {"dirty","Dirty Wings","Josh Woodward","#E5D4B9","2"},
          {"softpop","Free Soft Pop","Amarent","#F4C1C5","3"},
          {"electronic","Free Electronic Music","Amarent","#A7E8FA","4"},
          {"jazz","End of Line","Quantum Jazz","#EBCB83","5"},
          {"kuddel","Kuddelmuddel","Jahzzar","#C6EDE1","6"},
          {"super","Super","Jahzzar","#E5A2FA","7"}
        };
        for(String[] d:data) {
            BufferedImage source=ImageIO.read(in.resolve(d[0]+".jpg").toFile());
            if(source==null) throw new IllegalArgumentException("Bad image "+d[0]);
            int n=640;
            BufferedImage art=new BufferedImage(n,n,BufferedImage.TYPE_INT_RGB);
            Graphics2D g=art.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_RENDERING,RenderingHints.VALUE_RENDER_QUALITY);
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION,RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING,RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            double scale=Math.max((double)n/source.getWidth(),(double)n/source.getHeight());
            int w=(int)(source.getWidth()*scale),h=(int)(source.getHeight()*scale);
            g.drawImage(source,(n-w)/2,(n-h)/2,w,h,null);
            Color tint=Color.decode(d[3]);
            g.setComposite(AlphaComposite.SrcOver.derive(0.16f));g.setColor(tint);g.fillRect(0,0,n,n);
            g.setComposite(AlphaComposite.SrcOver);
            g.setPaint(new GradientPaint(0,260,new Color(0,0,0,0),0,640,new Color(0,0,0,225)));g.fillRect(0,240,n,400);
            g.setColor(tint);g.fillRect(40,450,52,5);
            int sz=d[1].length()>22?48:54;
            Font title=new Font("Segoe UI",Font.BOLD,sz);g.setFont(title);
            String[] words=d[1].split(" ");java.util.List<String> lines=new java.util.ArrayList<>();String line="";
            for(String word:words){String next=line.isEmpty()?word:line+" "+word;if(!line.isEmpty()&&g.getFontMetrics().stringWidth(next)>560){lines.add(line);line=word;}else line=next;}if(!line.isEmpty())lines.add(line);
            int y=558-(lines.size()-1)*(sz+3);
            g.setColor(Color.WHITE);for(String l:lines){g.drawString(l,40,y);y+=sz+3;}
            g.setFont(new Font("Segoe UI",Font.PLAIN,26));g.setColor(tint);g.drawString(d[2].toUpperCase(java.util.Locale.ROOT),42,603);
            g.dispose();
            String name="6d656c6f-6479-4300-9000-"+String.format("%012d",Integer.parseInt(d[4]))+".png";
            ImageIO.write(art,"PNG",out.resolve(name).toFile());System.out.println("COVER_OK "+d[0]+" "+name);
        }
    }
}
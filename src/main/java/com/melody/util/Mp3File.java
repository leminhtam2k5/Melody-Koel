package com.melody.util;

import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.file.Path;

/** Verifies MPEG Layer III frame boundaries without rewriting the source file. */
public final class Mp3File {
    private static final int[] MPEG1 = {0,32,40,48,56,64,80,96,112,128,160,192,224,256,320};
    private static final int[] MPEG2 = {0,8,16,24,32,40,48,56,64,80,96,112,128,144,160};
    private static final int[] SAMPLE_RATES = {44100,48000,32000};

    private Mp3File() {}

    public static boolean hasAudio(Path path, boolean complete) throws IOException {
        return scan(path,complete,false)>0;
    }

    /** Calculate playback length from the sample count of each MPEG audio frame. */
    public static int durationSeconds(Path path) throws IOException {
        double seconds=scan(path,true,true);
        if(seconds<=0)throw new IllegalArgumentException("Invalid or unsupported MP3 file");
        return Math.max(1,(int)Math.round(seconds));
    }

    private static double scan(Path path, boolean complete, boolean allowTags) throws IOException {
        try(RandomAccessFile input=new RandomAccessFile(path.toFile(),"r")){
            long end=input.length(), position=0;
            if(end<10)return -1;
            if(input.readUnsignedByte()=='I' && input.readUnsignedByte()=='D' && input.readUnsignedByte()=='3'){
                int major=input.readUnsignedByte();
                input.readUnsignedByte();
                int flags=input.readUnsignedByte();
                position=10;
                int size=0;
                for(int i=0;i<4;i++){
                    int value=input.readUnsignedByte();
                    if(value>=128)return -1;
                    size=(size<<7)|value;
                }
                position+=size;
                if(major==4&&(flags&16)!=0)position+=10;
            }
            if(end>=128){
                input.seek(end-128);
                if(input.readUnsignedByte()=='T'&&input.readUnsignedByte()=='A'&&input.readUnsignedByte()=='G')end-=128;
            }
            // APEv2 tags can appear after the last frame (and before an ID3v1 tag).
            if(allowTags && end>=32){
                input.seek(end-32);
                byte[] signature=new byte[8];input.readFully(signature);
                if("APETAGEX".equals(new String(signature,java.nio.charset.StandardCharsets.US_ASCII))){
                    input.skipBytes(4);
                    long size=Integer.toUnsignedLong(Integer.reverseBytes(input.readInt()));
                    if(size>=32 && size<=end-position){
                        end-=size;
                        if(end-position>=32){
                            input.seek(end-32);input.readFully(signature);
                            if("APETAGEX".equals(new String(signature,java.nio.charset.StandardCharsets.US_ASCII)))end-=32;
                        }
                    }
                }
            }
            int frames=0;
            double seconds=0;
            while(position+4<=end){
                input.seek(position);
                int header=input.readInt();
                int version=(header>>>19)&3, layer=(header>>>17)&3;
                int bitrate=(header>>>12)&15, sample=(header>>>10)&3;
                if((header&0xffe00000)!=0xffe00000||version==1||layer!=1||bitrate==0||bitrate==15||sample==3){
                    if(allowTags && frames>=2 && zeroPadding(input,position,end)){position=end;break;}
                    return -1;
                }
                int rate=SAMPLE_RATES[sample]>>(version==3?0:version==2?1:2);
                int kilobits=(version==3?MPEG1:MPEG2)[bitrate];
                int length=(version==3?144000:72000)*kilobits/rate+((header>>>9)&1);
                position+=length;
                if(position>end)return -1;
                seconds+=(version==3?1152.0:576.0)/rate;
                if(++frames>=2&&!complete)return seconds;
            }
            if(allowTags && frames>=2 && position<end && zeroPadding(input,position,end))position=end;
            return frames>=2&&position==end?seconds:-1;
        }
    }

    private static boolean zeroPadding(RandomAccessFile input,long start,long end) throws IOException {
        if(end-start>8192)return false;
        input.seek(start);
        while(input.getFilePointer()<end)if(input.readUnsignedByte()!=0)return false;
        return true;
    }

    public static void main(String[] args) throws IOException {
        if(args.length!=1||!hasAudio(Path.of(args[0]),true)){
            System.err.println("Incomplete or unsupported MP3.");
            System.exit(1);
        }
    }
}

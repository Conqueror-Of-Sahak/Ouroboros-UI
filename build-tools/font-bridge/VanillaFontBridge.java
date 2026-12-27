/* Reads the player's Skyrim BSA without modifying it. No external libraries.
 * Format reference: bethesda-structs/archive/bsa.py (structural layout).
 * Fonts are exported separately by JPEXS, then validated and copied here.
 */
import java.io.*;
import java.nio.*;
import java.nio.charset.*;
import java.nio.file.*;
import java.util.*;
import java.util.stream.*;
import java.util.zip.*;

public final class VanillaFontBridge {
    private static final int LIMIT = 64 * 1024 * 1024;
    private static void need(boolean ok, String why) throws IOException {
        if (!ok) throw new IOException(why);
    }
    private static int le32(RandomAccessFile f) throws IOException { return Integer.reverseBytes(f.readInt()); }
    private static long u32(RandomAccessFile f) throws IOException { return Integer.toUnsignedLong(le32(f)); }
    private static int little(byte[] b, int p) { return ByteBuffer.wrap(b,p,4).order(ByteOrder.LITTLE_ENDIAN).getInt(); }
    private static String cstring(RandomAccessFile f) throws IOException {
        ByteArrayOutputStream s = new ByteArrayOutputStream();
        for (int i=0;i<1024;i++) { int c=f.readUnsignedByte(); if(c==0)return s.toString("UTF-8");s.write(c); }
        throw new IOException("Invalid BSA filename.");
    }
    private static final class Entry {String folder,name;long offset;int size;}
    static byte[] extract(Path path) throws IOException {
        try (RandomAccessFile f = new RandomAccessFile(path.toFile(),"r")) {
            need(le32(f)==0x00415342,"Not a BSA archive.");
            int version=le32(f);need(version==104 || version==105,"Expected Skyrim BSA v104/v105.");
            long directory=u32(f);int flags=le32(f),folders=le32(f),files=le32(f);
            need((flags&3)==3 && folders>0 && folders<100000 && files>0 && files<1000000,"Unsupported BSA directory.");
            f.skipBytes(12);f.seek(directory);
            int[] counts=new int[folders];int sum=0;
            for(int i=0;i<folders;i++) {
                f.skipBytes(8);counts[i]=le32(f);sum+=counts[i];
                need(counts[i]>=0 && counts[i]<=files,"Invalid BSA file count.");
                f.skipBytes(version==105?12:4);
            }
            need(sum==files,"BSA file count mismatch.");
            List<Entry> entries=new ArrayList<>();
            for(int i=0;i<folders;i++) {
                int n=f.readUnsignedByte();need(n>0,"Invalid BSA folder name.");
                byte[] name=new byte[n];f.readFully(name);
                String folder=new String(name,0,name[n-1]==0?n-1:n,StandardCharsets.UTF_8).replace('/','\\');
                for(int j=0;j<counts[i];j++) {
                    f.skipBytes(8);Entry e=new Entry();e.folder=folder;e.size=le32(f);e.offset=u32(f);entries.add(e);
                }
            }
            for(Entry e:entries)e.name=cstring(f);
            Entry selected=null;
            for(Entry e:entries)if((e.folder+"\\"+e.name).equalsIgnoreCase("interface\\fonts_en.swf")) {selected=e;break;}
            need(selected!=null,"interface/fonts_en.swf is missing from Skyrim - Interface.bsa.");
            int length=selected.size&0x3fffffff;
            need(length>0 && length<LIMIT && selected.offset+length<=f.length(),"Invalid font entry size.");
            f.seek(selected.offset);byte[] data=new byte[length];f.readFully(data);
            int start=0;
            if((flags&0x100)!=0) {start=1+(data[0]&255);need(start<data.length,"Invalid embedded BSA filename.");}
            boolean compressed=((flags&4)!=0)^((selected.size&0x40000000)!=0);
            byte[] result;
            if(compressed) {
                need(start+4<=data.length,"Missing compressed size.");
                int expected=little(data,start);need(expected>0 && expected<LIMIT,"Invalid expanded font size.");start+=4;
                if(version==105)result=lz4(data,start,expected);
                else {
                    try(InputStream in=new InflaterInputStream(new ByteArrayInputStream(data,start,data.length-start))) {
                        result=new byte[expected];int total=0,n;
                        while(total<expected && (n=in.read(result,total,expected-total))>0)total+=n;
                        need(total==expected && in.read()==-1,"Zlib font size mismatch.");
                    }
                }
            } else result=Arrays.copyOfRange(data,start,data.length);
            need(result.length>8 && (result[0]=='F'||result[0]=='C'||result[0]=='G') &&
                 ((result[1]=='W'&&result[2]=='S')||(result[1]=='F'&&result[2]=='X')),"Font entry is not SWF/GFX.");
            return result;
        }
    }
    static byte[] lz4(byte[] data,int p,int expected) throws IOException {
        byte[] out=new byte[expected];int used=0;
        if(data.length-p>=7 && little(data,p)==0x184d2204) {
            p+=4;int flags=data[p++]&255;p++;need((flags&0xc0)==0x40,"Unsupported LZ4 frame version.");
            if((flags&8)!=0)p+=8;if((flags&1)!=0)p+=4;p++; // Optional size/dictionary and header checksum.
            while(true) {
                need(p+4<=data.length,"Truncated LZ4 frame.");int block=little(data,p);p+=4;if(block==0)break;
                boolean raw=(block&0x80000000)!=0;int size=block&0x7fffffff;
                need(size>0 && size<=data.length-p,"Invalid LZ4 block size.");
                if(raw) {need(size<=expected-used,"LZ4 output overflow.");System.arraycopy(data,p,out,used,size);used+=size;}
                else used=block(data,p,p+size,out,used,(flags&0x20)!=0?used:0);
                p+=size;if((flags&0x10)!=0)p+=4;
            }
            if((flags&4)!=0)p+=4;
            need(p==data.length,"Trailing or truncated LZ4 data.");
        } else used=block(data,p,data.length,out,0,0);
        need(used==expected,"LZ4 expanded size mismatch.");return out;
    }
    private static int block(byte[] data,int p,int end,byte[] out,int used,int lower) throws IOException {
        while(p<end) {
            int token=data[p++]&255,length=token>>>4,n;
            if(length==15)do {need(p<end,"Truncated LZ4 literal.");n=data[p++]&255;length+=n;}while(n==255);
            need(length<=end-p && length<=out.length-used,"Invalid LZ4 literal length.");
            System.arraycopy(data,p,out,used,length);p+=length;used+=length;if(p==end)break;
            need(p+2<=end,"Truncated LZ4 offset.");int offset=(data[p]&255)|((data[p+1]&255)<<8);p+=2;
            need(offset>0 && offset<=used-lower,"Invalid LZ4 match offset.");length=(token&15)+4;
            if((token&15)==15)do {need(p<end,"Truncated LZ4 match.");n=data[p++]&255;length+=n;}while(n==255);
            need(length<=out.length-used,"LZ4 output overflow.");
            for(int i=0;i<length;i++){out[used]=out[used-offset];used++;}
        }
        return used;
    }
    private static final class Face {Path path;String names;boolean bold;}
    private static int u16(ByteBuffer b,int p){return Short.toUnsignedInt(b.getShort(p));}
    private static Face face(Path p) throws IOException {
        byte[] bytes=Files.readAllBytes(p);need(bytes.length>64 && bytes.length<LIMIT,"Invalid font size.");
        ByteBuffer b=ByteBuffer.wrap(bytes).order(ByteOrder.BIG_ENDIAN);need(b.getInt(0)==0x10000,"Expected TrueType font.");
        int count=u16(b,4);need(12+count*16<=bytes.length,"Invalid font table directory.");
        Face f=new Face();f.path=p;StringBuilder names=new StringBuilder();boolean cmap=false,glyf=false;
        for(int i=0;i<count;i++) {
            int rec=12+i*16,tag=b.getInt(rec),off=b.getInt(rec+8),len=b.getInt(rec+12);
            need(off>=0 && len>=0 && off<=bytes.length-len,"Invalid font table bounds.");
            if(tag==0x636d6170)cmap=true;if(tag==0x676c7966)glyf=true;
            if(tag==0x68656164 && len>=46)f.bold=(u16(b,off+44)&1)!=0;
            if(tag==0x6e616d65) {
                need(len>=6,"Invalid font name table.");int records=u16(b,off+2),strings=off+u16(b,off+4);
                need(6+records*12<=len,"Invalid font name records.");
                for(int j=0;j<records;j++) {
                    int r=off+6+j*12,platform=u16(b,r),id=u16(b,r+6),length=u16(b,r+8),at=strings+u16(b,r+10);
                    need(at>=off && at<=off+len-length,"Invalid font name string.");
                    if(id==1||id==2||id==4||id==16||id==17)
                        names.append(new String(bytes,at,length,platform==0||platform==3?StandardCharsets.UTF_16BE:StandardCharsets.ISO_8859_1)).append(' ');
                }
            }
        }
        need(cmap&&glyf,"Font has no character map/outlines.");f.names=names.toString().toLowerCase(Locale.ROOT).replaceAll("[^a-z]","");
        return f;
    }
    static void install(Path exported,Path destination) throws IOException {
        Face light=null,bold=null;
        List<Path> files;
        try(Stream<Path> s=Files.walk(exported)){files=s.filter(p->p.toString().toLowerCase(Locale.ROOT).endsWith(".ttf")).sorted().collect(Collectors.toList());}
        for(Path p:files) {
            Face f=face(p);if(!f.names.contains("futura")||!f.names.contains("condensed"))continue;
            if(f.names.contains("light") && !f.bold)light=f;
            else if(f.bold||f.names.contains("bold"))bold=f;
        }
        need(light!=null && bold!=null,"Vanilla Futura CondensedLight/Bold were not found. Select the unmodified Skyrim - Interface.bsa.");
        Files.createDirectories(destination);
        Files.copy(light.path,destination.resolve("SKYRIM_UI.TTF"),StandardCopyOption.REPLACE_EXISTING);
        Files.copy(bold.path,destination.resolve("SKYRIM_UI_BOLD.TTF"),StandardCopyOption.REPLACE_EXISTING);
        System.out.println("Verified vanilla Futura Light and Bold.");
    }
    public static void main(String[] args) {
        try {
            need(args.length==3,"Usage: extract <Skyrim - Interface.bsa> <fonts_en.swf> OR install <export-dir> <font-dir>");
            if(args[0].equals("extract")) {byte[] b=extract(Paths.get(args[1]));Files.write(Paths.get(args[2]),b);System.out.println("Read vanilla fonts from Skyrim archive.");}
            else if(args[0].equals("install")) install(Paths.get(args[1]),Paths.get(args[2]));
            else throw new IOException("Unknown font preparation command.");
        } catch(Exception ex) {System.err.println("FONT ERROR: "+ex.getMessage());System.exit(1);}
    }
}

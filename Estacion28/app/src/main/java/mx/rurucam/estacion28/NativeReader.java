package mx.rurucam.estacion28;

import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.view.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.json.*;

/** Offline reader for the bundled edition, independent of the WebView process. */
final class NativeReader {
    private final JourneyActivity activity;
    private final JSONObject book;
    private static final int NIGHT=0xff17162f, CREAM=0xfffff1dc, ROSE=0xffffc8b0, WINE=0xff7c2e49;
    private LinearLayout page;
    private int screen=0;
    private static final int HOME=0, LETTER=17, PREV=18, NEXT=19, TRAIN=20, FLIP=21;
    private boolean flipped;
    private int dp(int n){return Math.round(n*activity.getResources().getDisplayMetrics().density);}

    NativeReader(JourneyActivity activity) throws IOException,JSONException {
        this.activity=activity;
        StringBuilder text=new StringBuilder();
        try(Reader in=new InputStreamReader(activity.getAssets().open("lectura.json"),StandardCharsets.UTF_8)){
            char[] buffer=new char[8192];
            int count;
            while((count=in.read(buffer))!=-1)text.append(buffer,0,count);
        }
        book=new JSONObject(text.toString());
    }

    private Bitmap picture(String name, int sample) {
        try(InputStream in=activity.getAssets().open(name)){
            BitmapFactory.Options opt=new BitmapFactory.Options();
            opt.inSampleSize=sample;
            return BitmapFactory.decodeStream(in,null,opt);
        }catch(IOException missing){return null;}
    }

    private void start(boolean cover){
        FrameLayout frame=new FrameLayout(activity);
        frame.setBackgroundColor(NIGHT);
        if(cover){
            Bitmap lake=picture("lago.png",2);
            if(lake!=null){
                ImageView image=new ImageView(activity);
                image.setImageBitmap(lake);
                image.setScaleType(ImageView.ScaleType.CENTER_CROP);
                frame.addView(image,new FrameLayout.LayoutParams(-1,-1));
            }
            View tint=new View(activity);
            tint.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                    new int[]{0xcc10152d,0x190f1232,0xf5141231}));
            frame.addView(tint,new FrameLayout.LayoutParams(-1,-1));
        }
        ScrollView holder=new ScrollView(activity);
        holder.setFillViewport(true);
        page=new LinearLayout(activity);
        page.setGravity(Gravity.CENTER_HORIZONTAL);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setPadding(dp(16),dp(18),dp(16),dp(18));
        holder.addView(page,new ScrollView.LayoutParams(-1,-2));
        frame.addView(holder,new FrameLayout.LayoutParams(-1,-1));
        frame.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener(){
            public WindowInsets onApplyWindowInsets(View v,WindowInsets i){
                v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
                return i;
            }
        });
        activity.setContentView(frame);
    }

    private TextView label(String value,int size,int color,boolean serif){
        TextView text=new TextView(activity);
        text.setText(value);text.setTextColor(color);text.setTextSize(size);
        text.setGravity(Gravity.CENTER);text.setMaxWidth(dp(650));text.setPadding(dp(6),dp(4),dp(6),dp(4));
        if(serif)text.setTypeface(Typeface.SERIF);
        text.setShadowLayer(8,0,2,0x990b0a22);
        page.addView(text);
        return text;
    }

    private LinearLayout row(){
        LinearLayout row=new LinearLayout(activity);row.setGravity(Gravity.CENTER);
        page.addView(row,new LinearLayout.LayoutParams(-1,-2));
        return row;
    }
    private void button(LinearLayout row,String text,final int action,boolean bright){
        Button button=new Button(activity);
        button.setText(text);button.setAllCaps(false);button.setTextSize(16);
        button.setPadding(dp(12),dp(8),dp(12),dp(8));button.setMinWidth(dp(48));
        button.setMinHeight(dp(46));button.setTextColor(bright?NIGHT:CREAM);
        GradientDrawable background=new GradientDrawable();
        background.setColor(bright?CREAM:0xe52a2746);background.setCornerRadius(dp(30));
        background.setStroke(dp(1),0x75ffd5b9);button.setBackground(background);
        LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(-2,-2);params.setMargins(dp(4),dp(4),dp(4),dp(4));
        row.addView(button,params);
        button.setOnClickListener(new View.OnClickListener(){
            public void onClick(View v){
                if(action==TRAIN){activity.openJourney();return;}
                if(action==HOME){home(null);return;}
                if(action==LETTER){letter();return;}
                if(action==FLIP){photo(screen,!flipped);return;}
                if(action==NEXT){photo(screen==16?1:screen+1,false);return;}
                if(action==PREV){photo(screen==1?16:screen-1,false);return;}
                photo(action,false);
            }
        });
    }

    void home(String notice){
        screen=HOME;flipped=false;start(true);
        TextView title=label("Estación 28",42,CREAM,true);
        title.setContentDescription("Estación 28. Portada");
        label(book.optString("subtitle"),17,ROSE,false);
        if(notice!=null)label(notice,16,CREAM,false);
        page.addView(new View(activity),new LinearLayout.LayoutParams(1,dp(62),1));
        button(row(),"Viaje interactivo  →",TRAIN,true);
        LinearLayout shortcuts=row();
        button(shortcuts,"Álbum",1,false);button(shortcuts,"Carta",LETTER,false);
        label("Lectura directa de la edición incluida",13,CREAM,false);
    }

    private void paper(String text){
        TextView note=label(text,19,0xff38263a,false);
        note.setShadowLayer(0,0,0,0);
        note.setGravity(Gravity.START);
        note.setLineSpacing(dp(3),1.24f);
        note.setPadding(dp(23),dp(22),dp(23),dp(22));
        GradientDrawable bg=new GradientDrawable();bg.setColor(CREAM);bg.setCornerRadius(dp(15));
        note.setBackground(bg);note.setTextIsSelectable(true);
    }
    private void letter(){
        screen=LETTER;flipped=false;start(false);
        button(row(),"Volver a la estación",HOME,false);
        label(book.optString("saludo"),32,ROSE,true);
        paper(book.optString("carta")+"\n\n"+book.optString("firma"));
        button(row(),"Nuestro álbum",1,true);
    }
    private void photo(int n,boolean back){
        screen=n;flipped=back;start(false);
        LinearLayout nav=row();
        button(nav,"‹",PREV,false);button(nav,String.format(Locale.ROOT,"%02d / 16   ·   Inicio",n),HOME,false);button(nav,"›",NEXT,false);
        label(book.optJSONArray("fechas").optString(n-1),16,ROSE,false);
        String caption=book.optJSONArray("titulos").optString(n-1);
        String dedication=book.optJSONArray("relatos").optString(n-1).trim();
        if(back)paper(dedication);
        else{
            Bitmap bitmap=picture(String.format(Locale.ROOT,"%02d.jpg",n),1);
            if(bitmap!=null){
                ImageView image=new ImageView(activity);
                image.setContentDescription(caption);image.setAdjustViewBounds(true);
                image.setScaleType(ImageView.ScaleType.FIT_CENTER);image.setImageBitmap(bitmap);
                image.setMaxHeight(Math.max(dp(210),activity.getResources().getDisplayMetrics().heightPixels-dp(248)));
                image.setBackgroundColor(CREAM);image.setPadding(dp(5),dp(5),dp(5),dp(5));
                page.addView(image,new LinearLayout.LayoutParams(-2,-2));
            }else label(caption+" "+n,32,CREAM,true);
        }
        if(!dedication.isEmpty())button(row(),back?"Volver a la foto":"Leer el reverso",FLIP,true);
        button(row(),"Leer la carta",LETTER,false);
    }
    boolean back(){
        if(screen==HOME)return false;
        if(flipped)photo(screen,false);else home(null);
        return true;
    }
}

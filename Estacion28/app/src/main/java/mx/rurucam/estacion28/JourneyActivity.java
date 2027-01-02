package mx.rurucam.estacion28;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import java.io.*;
import java.util.Collections;

public final class JourneyActivity extends Activity {
    private static final int OPEN = 28;
    private static final String ORIGIN="https://appassets.androidplatform.net/";
    private WebView web;
    private NativeReader reader;
    private ValueCallback<Uri[]> pending;
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        try {reader=new NativeReader(this);reader.home(null);}
        catch(Exception missing){openJourney();}
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, new android.window.OnBackInvokedCallback() {
                    @Override public void onBackInvoked() {backInJourney();}
                });
        }
    }
    void openJourney(){
        try {launchWeb();}
        catch(RuntimeException unavailable){returnToReader("Usa el álbum o la carta para leer sin el viaje.");}
    }
    private void returnToReader(String notice) {
        WebView old=web;web=null;
        if(pending!=null){pending.onReceiveValue(null);pending=null;}
        if(old!=null){
            if(old.getParent() instanceof ViewGroup)((ViewGroup)old.getParent()).removeView(old);
            old.destroy();
        }
        if(reader!=null)reader.home(notice);
        else finish();
    }
    private void launchWeb(){
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(18,21,50));
        WebSettings cfg=web.getSettings();
        cfg.setAllowFileAccess(false);
        cfg.setAllowContentAccess(false);
        cfg.setBlockNetworkLoads(true);
        cfg.setDomStorageEnabled(true);
        cfg.setJavaScriptEnabled(true);
        cfg.setGeolocationEnabled(false);
        cfg.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        cfg.setSupportMultipleWindows(false);
        cfg.setMediaPlaybackRequiresUserGesture(true);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail detail) {
                if (v==web && !isFinishing() && !isDestroyed())
                    returnToReader("El viaje se interrumpió. Puedes seguir leyendo aquí.");
                return true;
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest request,WebResourceError error) {
                if(request.isForMainFrame() && v==web && !isFinishing() && !isDestroyed())
                    returnToReader("El viaje no pudo abrirse. Aquí tienes tus recuerdos.");
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest request){
                String uri=request.getUrl().toString();
                if (uri.startsWith(ORIGIN) && uri.substring(ORIGIN.length()).matches("(0[1-9]|1[0-6])[.]jpg")) {
                    try {return new WebResourceResponse("image/jpeg",null,getAssets().open(request.getUrl().getLastPathSegment()));}
                    catch(IOException ignored){}
                }
                if ((ORIGIN+"lago.png").equals(uri)||(ORIGIN+"bosque.png").equals(uri)) {
                    try {return new WebResourceResponse("image/png",null,getAssets().open(request.getUrl().getLastPathSegment()));}
                    catch(IOException ignored){}
                }
                if ((ORIGIN+"index.html").equals(uri)) {
                    try {return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));}
                    catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> result,FileChooserParams f) {
                if(!(ORIGIN+"index.html").equals(v.getUrl()))return false;
                if(pending!=null)pending.onReceiveValue(null);
                pending=result;
                Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                     .setType("*/*").putExtra(Intent.EXTRA_LOCAL_ONLY,true)
                     .putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/json","text/plain","application/octet-stream"});
                try{startActivityForResult(i, OPEN);}
                catch(Exception ex){pending.onReceiveValue(null);pending=null;}
                return true;
            }
        });
        web.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener(){ public WindowInsets onApplyWindowInsets(View v,WindowInsets i){
            v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
            return i;}
        });
        setContentView(web);
        web.loadUrl(ORIGIN+"index.html");
    }
    @Override protected void onActivityResult(int code,int result,Intent data) {
        super.onActivityResult(code,result,data);
        if(code==OPEN && pending!=null){
            Uri u=result==RESULT_OK && data!=null?data.getData():null;
            pending.onReceiveValue(u!=null && "content".equals(u.getScheme()) ? new Uri[]{u} : null);
            pending=null;
        }
    }
    private void backInJourney() {
        if (isFinishing() || isDestroyed()) return;
        if(web==null){if(reader==null||!reader.back())moveTaskToBack(true);return;}
        final WebView current=web;
        web.evaluateJavascript("typeof window.volverEnAndroid === 'function' && window.volverEnAndroid()", new ValueCallback<String>() {
            @Override public void onReceiveValue(String result) {
                if (current==web && !"true".equals(result) && !isFinishing() && !isDestroyed()) returnToReader(null);
            }
        });
    }
    @Override public void onBackPressed(){backInJourney();}
    @Override protected void onPause(){if(web!=null){web.evaluateJavascript("window.pauseJourney && pauseJourney()",null);web.onPause();}super.onPause();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override protected void onDestroy(){
        if(pending!=null){pending.onReceiveValue(null);pending=null;}
        if(web!=null)web.destroy();super.onDestroy();
    }
}

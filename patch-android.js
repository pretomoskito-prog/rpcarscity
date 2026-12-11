// Roda DEPOIS de "npx cap add android": tela cheia imersiva, paisagem, tela sempre ligada e ícones do jogo.
const fs=require('fs'),path=require('path');
console.log('patch-android.js v3 (ícones: resources/android-icons, com compatibilidade com resources/android)');
const A=path.join(__dirname,'..','android');
const R=['android-icons','android'].map(n=>path.join(__dirname,'..','resources',n)).find(d=>fs.existsSync(d)&&fs.statSync(d).isDirectory());
if(!fs.existsSync(A)){console.error('Pasta android/ não existe. Rode: npx cap add android');process.exit(1)}
// 1) MainActivity: modo imersivo (sem barras), tela ligada
const pkgDir=path.join(A,'app','src','main','java','br','rpcarscity','arrancada3d');fs.mkdirSync(pkgDir,{recursive:true});
fs.writeFileSync(path.join(pkgDir,'MainActivity.java'),`package br.rpcarscity.arrancada3d;

import android.os.Bundle;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    immersive();
  }
  @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) immersive(); }
  private void immersive() {
    WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
    WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
    c.hide(WindowInsetsCompat.Type.systemBars());
    c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
  }
}
`);
// 2) Manifest: paisagem + GPU + sem tráfego sem criptografia
const mf=path.join(A,'app','src','main','AndroidManifest.xml');let m=fs.readFileSync(mf,'utf8');
if(!m.includes('sensorLandscape'))m=m.replace(/<activity\b/,'<activity android:screenOrientation="sensorLandscape" android:hardwareAccelerated="true"');
if(!m.includes('usesCleartextTraffic'))m=m.replace(/<application\b/,'<application android:usesCleartextTraffic="false"');
fs.writeFileSync(mf,m);
// 3) Ícones
const res=path.join(A,'app','src','main','res');
try{
  if(!R)throw new Error('pasta de ícones não encontrada (resources/android-icons)');
  for(const d of fs.readdirSync(R)){const src=path.join(R,d);if(!fs.statSync(src).isDirectory())continue;
    const to=path.join(res,d);fs.mkdirSync(to,{recursive:true});
    for(const f of fs.readdirSync(src))fs.copyFileSync(path.join(src,f),path.join(to,f))}
}catch(e){console.warn('AVISO: ícones personalizados não aplicados ('+e.message+'). O app será gerado com o ícone padrão do Capacitor.')}
// 4) fundo escuro no tema (sem flash branco)
const st=path.join(res,'values','styles.xml');if(fs.existsSync(st)){let s=fs.readFileSync(st,'utf8');if(!s.includes('#07060c'))s=s.replace(/<style name="AppTheme.NoActionBar"[^>]*>/,x=>x+'\n        <item name="android:windowBackground">#07060c</item>');fs.writeFileSync(st,s)}
console.log('Android ajustado (imersivo, paisagem, ícones).');

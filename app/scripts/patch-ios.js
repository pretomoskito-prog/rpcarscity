// Roda DEPOIS de "npx cap add ios": paisagem, tela cheia (sem barra de status) e ícone do jogo.
const fs=require('fs'),path=require('path');
const I=path.join(__dirname,'..','ios','App','App');
if(!fs.existsSync(I)){console.error('Pasta ios/ não existe. Rode: npx cap add ios');process.exit(1)}
const pf=path.join(I,'Info.plist');let p=fs.readFileSync(pf,'utf8');
const land='<array>\n\t\t<string>UIInterfaceOrientationLandscapeLeft</string>\n\t\t<string>UIInterfaceOrientationLandscapeRight</string>\n\t</array>';
p=p.replace(/(<key>UISupportedInterfaceOrientations(?:~ipad)?<\/key>\s*)<array>[\s\S]*?<\/array>/g,(m,k)=>k+land);
if(!p.includes('UIStatusBarHidden'))p=p.replace(/<\/dict>\s*<\/plist>/,'\t<key>UIStatusBarHidden</key>\n\t<true/>\n\t<key>UIViewControllerBasedStatusBarAppearance</key>\n\t<false/>\n\t<key>UIRequiresFullScreen</key>\n\t<true/>\n\t<key>ITSAppUsesNonExemptEncryption</key>\n\t<false/>\n</dict>\n</plist>');
fs.writeFileSync(pf,p);
const ic=path.join(I,'Assets.xcassets','AppIcon.appiconset');
const ico=['ios-icons','ios'].map(n=>path.join(__dirname,'..','resources',n,'AppIcon-512@2x.png')).find(f=>fs.existsSync(f));
if(fs.existsSync(ic)&&ico)fs.copyFileSync(ico,path.join(ic,'AppIcon-512@2x.png'));
else console.warn('AVISO: ícone iOS não encontrado; será usado o ícone padrão.');
console.log('iOS ajustado (paisagem, tela cheia, ícone).');

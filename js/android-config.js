/* ============================================================================
   CONFIGURAÇÃO ÚNICA DO DOWNLOAD ANDROID  (página: /download/android)
   Para publicar ou trocar o APK, edite SÓ este arquivo e publique de novo.
   Passo a passo no fim do arquivo LEIA-ME_ANDROID_MEGA.txt
   ============================================================================ */
window.RPCC_ANDROID = {
  // 1) Link público do MEGA (botão "Obter link" > "Link com chave"). Ex.: 'https://mega.nz/file/j740EYTD#gK-oKlrI78gxrZI9F5xIxLKdl2P0_QxwqVuMxHYufaM'
  //    Enquanto estiver vazio, a página mostra "APK em preparação" e o botão fica desativado.
  megaUrl: 'https://mega.nz/file/v3AFAboa#Rio9CEs4x78h_-EGeQgmM4jHUBOFx4TLQ1uERE_VT4I',   // APK completo
  megaUrl2: '',  // opcional: segunda parte (deixe vazio se o APK for um arquivo só)

  // 2) Dados da versão disponível (mostrados na página)
  versao: '4.51',            // ex.: '1.0'   (o nome exibido será "RPcarsCity Android v1.0")
  tamanho: '',           // ex.: '128 MB'  -> use o tamanho REAL do arquivo APK
  data: '31/12/2026',              // ex.: '12/12/2026'
  pacote: 'br.rpcarscity.arrancada3d',   // ID do pacote do aplicativo (confira no APK gerado)
  androidMinimo: 'Android 8.0 ou superior',
  sha256: '',            // opcional: hash SHA-256 do APK para o jogador conferir

  // 3) Novidades desta versão (lista)
  novidades: ['Dacia Logan, roda Vörsteiner, pintura de rodas, Comando Bravo e kits de motor','Servidor online novo: gerador do CEO e VIP funcionando no Android','Loja VIP (Prata, Ouro e Diamante)','Banco esportivo Sparco em todos os carros','Contador de FPS corrigido e jogadores online na tela','Chuva removida e botão do Discord','Mais FPS no box e na cidade'],         // ex.: ['Modo online', 'Melhorias de desempenho']

  // 4) Histórico (opcional): versões anteriores, a mais nova primeiro
  historico: []          // ex.: [{versao:'1.0', data:'12/12/2026', nota:'Primeira versão'}]
};

/* ============================================================================
   CONFIGURAÇÃO ÚNICA DO DOWNLOAD ANDROID  (página: /download/android)
   Para publicar ou trocar o APK, edite SÓ este arquivo e publique de novo.
   Passo a passo no fim do arquivo LEIA-ME_ANDROID_MEGA.txt
   ============================================================================ */
window.RPCC_ANDROID = {
  // 1) Link público do MEGA (botão "Obter link" > "Link com chave"). Ex.: 'https://mega.nz/file/AbCdEf12#chaveDoArquivo'
  //    Enquanto estiver vazio, a página mostra "APK em preparação" e o botão fica desativado.
  megaUrl: 'https://mega.nz/file/fuwDxYqC#0PyS-KqKLUlDugduhFqgcjwIZUNqrO-eVQeep2Q59V8',   // parte 1
  megaUrl2: 'https://mega.nz/file/fuwDxYqC#0PyS-KqKLUlDugduhFqgcjwIZUNqrO-eVQeep2Q59V8',  // parte 2 (mesma atualização; deixe '' se não houver)

  // 2) Dados da versão disponível (mostrados na página)
  versao: '4.17',            // ex.: '1.0'   (o nome exibido será "RPcarsCity Android v1.0")
  tamanho: '',           // ex.: '128 MB'  -> use o tamanho REAL do arquivo APK
  data: '13/12/2026',              // ex.: '12/12/2026'
  pacote: 'br.rpcarscity.arrancada3d',   // ID do pacote do aplicativo (confira no APK gerado)
  androidMinimo: 'Android 8.0 ou superior',
  sha256: '',            // opcional: hash SHA-256 do APK para o jogador conferir

  // 3) Novidades desta versão (lista)
  novidades: ['NPCs no modo online','Chat corrigido no celular','Cargos MOD e CEO','Prêmios: 1k solo, 5k/2k contra jogador'],         // ex.: ['Modo online', 'Melhorias de desempenho']

  // 4) Histórico (opcional): versões anteriores, a mais nova primeiro
  historico: []          // ex.: [{versao:'1.0', data:'12/12/2026', nota:'Primeira versão'}]
};

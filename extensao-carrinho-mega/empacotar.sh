#!/bin/sh
# Gera o .zip para enviar às lojas do Chrome e do Edge (sem a pasta de teste).
cd "$(dirname "$0")" && rm -f ../extensao-carrinho-mega.zip && zip -r -X ../extensao-carrinho-mega.zip manifest.json formato.js conteudo.js popup.html popup.js icones

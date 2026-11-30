"""Copiar texto para a área de transferência do Windows, pelo programa.

⚠️ Existe porque `navigator.clipboard` do WebView2 às vezes «dá certo» sem
gravar nada (janela sem foco, texto longo): o botão mostrava o aviso de copiado
e o Ctrl+V vinha vazio — foi o defeito do «Copiar prompt» de Explicações › Como
adicionar (2026-11-30). Aqui a gravação é pela API do Windows, que não depende
de foco nenhum. Fora do Windows devolve falha, e a tela cai no caminho do navegador.
"""

import ctypes
import sys
import time


class AreaDeTransferenciaMixin:

    def copiar_para_area_de_transferencia(self, texto):
        if sys.platform != 'win32':
            return {'success': False, 'error': 'só no Windows'}
        try:
            _gravar_windows(str(texto or ''))
            return {'success': True}
        except Exception as e:
            return {'success': False, 'error': str(e)}


def _gravar_windows(texto):
    from ctypes import wintypes
    CF_UNICODETEXT, GMEM_MOVEABLE = 13, 0x0002
    u32, k32 = ctypes.WinDLL('user32', use_last_error=True), ctypes.WinDLL('kernel32', use_last_error=True)
    u32.OpenClipboard.argtypes = [wintypes.HWND]
    u32.SetClipboardData.argtypes = [wintypes.UINT, wintypes.HANDLE]
    u32.SetClipboardData.restype = wintypes.HANDLE
    k32.GlobalAlloc.argtypes = [wintypes.UINT, ctypes.c_size_t]
    k32.GlobalAlloc.restype = wintypes.HGLOBAL
    k32.GlobalLock.argtypes = [wintypes.HGLOBAL]
    k32.GlobalLock.restype = wintypes.LPVOID
    k32.GlobalUnlock.argtypes = [wintypes.HGLOBAL]
    k32.GlobalFree.argtypes = [wintypes.HGLOBAL]

    dados = (texto.replace('\r\n', '\n').replace('\n', '\r\n') + '\0').encode('utf-16-le')
    # Outro programa pode estar com a área aberta: tenta por meio segundo.
    for _ in range(10):
        if u32.OpenClipboard(None):
            break
        time.sleep(0.05)
    else:
        raise OSError('a área de transferência está ocupada por outro programa')
    try:
        u32.EmptyClipboard()
        h = k32.GlobalAlloc(GMEM_MOVEABLE, len(dados))
        if not h:
            raise OSError('sem memória para copiar')
        p = k32.GlobalLock(h)
        ctypes.memmove(p, dados, len(dados))
        k32.GlobalUnlock(h)
        if not u32.SetClipboardData(CF_UNICODETEXT, h):
            k32.GlobalFree(h)
            raise OSError('o Windows recusou a cópia')
    finally:
        u32.CloseClipboard()

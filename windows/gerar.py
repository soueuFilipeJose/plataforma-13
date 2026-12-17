"""Cria o iniciador Win32 offline. Usa Python 3, GCC x86 e GNU binutils com i386pe.
Exemplo em Linux, na raiz do jogo:
    python3 windows/gerar.py index.html Plataforma-13.exe
"""
import argparse
import hashlib
from pathlib import Path
import struct
import subprocess
import tempfile

IMPORTS = {
    "kernel32": "GetModuleFileNameW CreateFileW ReadFile WriteFile CloseHandle "
                "DeleteFileW CreateDirectoryW GetLastError ExitProcess",
    "shell32": "SHGetFolderPathW ShellExecuteW",
    "ole32": "CoInitializeEx CoUninitialize",
    "user32": "MessageBoxW",
}

def build(index, output):
    html = index.read_bytes()
    if index.suffix.lower() != ".html" or not html or len(html) > 128*1024**2:
        raise ValueError("O jogo deve ser um HTML de até 128 MiB.")
    if output.suffix.lower() != ".exe":
        raise ValueError("Use a extensão .exe na saída.")
    code = Path(__file__).resolve().with_name("iniciar.c")
    key = hashlib.sha256(html).hexdigest()[:16]
    with tempfile.TemporaryDirectory() as temp:
        def call(*args):
            return subprocess.run(args, cwd=temp, check=True, stdout=subprocess.PIPE).stdout
        folder = Path(temp)
        (folder / "pagina.html").write_bytes(html)
        (folder / "pagina.s").write_text(
            '.section .rdata,"a"\n.globl _html\n_html:\n.incbin "pagina.html"\n'
            '.section .note.GNU-stack,"",@progbits\n', encoding="ascii")
        imports = "IMPORTS\n" + "".join(
            f"{name}={dll}.{name}\n"
            for dll, names in IMPORTS.items() for name in names.split()
        )
        (folder / "apis.def").write_text(imports, encoding="ascii")
        call("as", "--32", "pagina.s", "-o", "pagina.o")
        call("gcc", "-m32", "-Os", "-std=c11", "-Wall", "-Wextra", "-Werror",
             "-ffreestanding", "-fleading-underscore", "-fshort-wchar",
             "-fno-pie", "-fno-pic", "-fno-asynchronous-unwind-tables",
             "-fno-ident", "-fno-merge-constants", "-finput-charset=UTF-8",
             "-fwide-exec-charset=UTF-16LE", f"-DHTML_SIZE={len(html)}u",
             f'-DCACHE_FILE=L"\\\\jogo-{key}.html"', "-c", str(code), "-o", "app.o")
        call("ld", "-mi386pe", "--subsystem", "windows:6.1", "--major-os-version", "6",
             "--minor-os-version", "1", "--dynamicbase", "--nxcompat", "--no-seh",
             "--tsaware", "--no-insert-timestamp", "--entry", "_startup", "-s",
             "-o", "jogo.exe", "app.o", "pagina.o", "apis.def")
        info = call("objdump", "-p", "jogo.exe")
        exe = (folder / "jogo.exe").read_bytes()
        pos = struct.unpack_from("<I", exe, 60)[0]
        if (exe[:2] != b"MZ" or exe[pos:pos+6] != b"PE\0\0L\x01"
                or struct.unpack_from("<H", exe, pos+24+68)[0] != 2
                or exe.count(html) != 1
                or f"\\jogo-{key}.html\0".encode("utf-16le") not in exe
                or any(name.encode() not in info for names in IMPORTS.values()
                       for name in names.split())):
            raise ValueError("O executável não passou pela validação.")
        output.write_bytes(exe)
    print(f"{output.name} • Win32 • {len(exe)} bytes • HTML verificado")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path)
    parser.add_argument("exe", type=Path)
    args = parser.parse_args()
    build(args.html, args.exe)

/*
 * Plataforma 13, inicializador Win32. O HTML completo acompanha o programa.
 * Não há servidor nem dependências fora do Windows e do navegador padrão.
 * Para gerar o executável, use o script gerar.py que está nesta pasta.
 */
typedef unsigned int DWORD;
typedef __WCHAR_TYPE__ WCHAR;
typedef const WCHAR *Texto;
typedef void *Handle;
#define API __attribute__((stdcall))
#define MAX_PATH 260
#define INVALID_HANDLE ((Handle)-1)
#define GENERIC_READ 0x80000000u
#define GENERIC_WRITE 0x40000000u
#define FILE_SHARE_READ 1
#define CREATE_NEW 1
#define OPEN_EXISTING 3
#define FILE_ATTRIBUTE_NORMAL 128
#define ERROR_ALREADY_EXISTS 183
#define CSIDL_LOCAL_APPDATA 28
#define COINIT_APARTMENTTHREADED 2
#define COINIT_DISABLE_OLE1DDE 4
#define SW_SHOWNORMAL 1

/* Assinaturas das APIs do Windows usadas pelo inicializador. */
DWORD API GetModuleFileNameW(Handle, WCHAR *, DWORD);
Handle API CreateFileW(Texto, DWORD, DWORD, void *, DWORD, DWORD, Handle);
int API ReadFile(Handle, void *, DWORD, DWORD *, void *);
int API WriteFile(Handle, const void *, DWORD, DWORD *, void *);
int API CloseHandle(Handle);
int API DeleteFileW(Texto);
int API CreateDirectoryW(Texto, void *);
DWORD API GetLastError(void);
int API SHGetFolderPathW(Handle, int, Handle, DWORD, WCHAR *);
int API ShellExecuteW(Handle, Texto, Texto, Texto, Texto, int);
int API CoInitializeEx(void *, DWORD);
void API CoUninitialize(void);
int API MessageBoxW(Handle, Texto, Texto, DWORD);
void API ExitProcess(DWORD) __attribute__((noreturn));

extern const unsigned char html[HTML_SIZE];
static unsigned char buffer[16384];
static WCHAR path[MAX_PATH];

static int append(DWORD pos, Texto suffix) {
    while (*suffix) {
        if (pos >= MAX_PATH - 1) return 0;
        path[pos++] = *suffix++;
    }
    path[pos] = 0;
    return 1;
}

/* Apenas reutiliza um arquivo que coincida integralmente com a edição incluída. */
static int matches(void) {
    Handle file = CreateFileW(path, GENERIC_READ, FILE_SHARE_READ, 0,
                              OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, 0);
    if (file == INVALID_HANDLE) return 0;
    DWORD pos = 0, count;
    int ok = 0;
    while (ReadFile(file, buffer, sizeof buffer, &count, 0)) {
        if (!count) {
            ok = pos == HTML_SIZE;
            break;
        }
        if (count > HTML_SIZE - pos) break;
        for (DWORD i = 0; i < count; i++) {
            if (buffer[i] != html[pos++]) goto done;
        }
    }
done:
    CloseHandle(file);
    return ok;
}

static int sibling(void) {
    DWORD n = GetModuleFileNameW(0, path, MAX_PATH);
    if (!n || n >= MAX_PATH) return 0;
    while (n && path[n-1] != L'\\' && path[n-1] != L'/') n--;
    return n && append(n, L"index.html") && matches();
}

/* Se o executável estiver sozinho, cria sua cópia em LocalAppData.
   Não substitui arquivos existentes, mesmo quando tiverem sido alterados. */
static int standalone(void) {
    if (SHGetFolderPathW(0, CSIDL_LOCAL_APPDATA, 0, 0, path) != 0) return 0;
    DWORD n = 0;
    while (n < MAX_PATH && path[n]) n++;
    if (!append(n, L"\\Plataforma 13")) return 0;
    if (!CreateDirectoryW(path, 0) && GetLastError() != ERROR_ALREADY_EXISTS) return 0;
    while (path[n]) n++;
    if (!append(n, CACHE_FILE)) return 0;
    if (matches()) return 1;
    Handle file = CreateFileW(path, GENERIC_WRITE, 0, 0,
                              CREATE_NEW, FILE_ATTRIBUTE_NORMAL, 0);
    if (file == INVALID_HANDLE) return 0;
    DWORD written;
    int ok = WriteFile(file, html, HTML_SIZE, &written, 0) && written == HTML_SIZE;
    if (!CloseHandle(file) || !ok) {
        DeleteFileW(path);
        return 0;
    }
    return 1;
}

static int run(void) {
    if (!sibling() && !standalone()) {
        MessageBoxW(0, L"Não foi possível preparar o jogo. Extraia o ZIP e abra index.html no navegador.",
                    L"Plataforma 13", 16);
        return 1;
    }
    if (ShellExecuteW(0, L"open", path, 0, 0, SW_SHOWNORMAL) <= 32) {
        MessageBoxW(0, L"Não foi possível abrir o navegador padrão. Abra index.html no Chrome, Edge ou Firefox.",
                    L"Plataforma 13", 16);
        return 2;
    }
    return 0;
}

void startup(void) {
    int com = CoInitializeEx(0, COINIT_APARTMENTTHREADED | COINIT_DISABLE_OLE1DDE);
    int result = run();
    if (com >= 0) CoUninitialize();
    ExitProcess(result);
}

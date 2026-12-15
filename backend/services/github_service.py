import os
import tempfile
from git import Repo


MAX_REPO_FILES = 80
MAX_FILE_BYTES = 250_000
MAX_FILE_CHARS = 8_000
MAX_TOTAL_CHARS = 500_000

IGNORED_DIRS = {
    ".git", "node_modules", "venv", ".venv", "__pycache__", "build", "dist",
    ".next", ".idea", ".vscode", ".turbo", ".cache", "coverage", "vendor",
    "target", ".pytest_cache", ".mypy_cache", ".ruff_cache", "bower_components",
}
SUPPORTED_EXTENSIONS = {
    ".py", ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".java", ".go",
    ".rs", ".c", ".h", ".cc", ".cpp", ".hpp", ".cs", ".rb", ".php", ".swift",
    ".kt", ".kts", ".scala", ".vue", ".svelte", ".html", ".css", ".scss",
    ".json", ".yaml", ".yml", ".toml", ".md", ".sql", ".sh", ".bat", ".ps1",
    ".dockerfile", ".graphql", ".proto",
}
IMPORTANT_FILENAMES = {
    "readme", "dockerfile", "makefile", "procfile", "requirements.txt", "pyproject.toml",
    "package.json", "cargo.toml", "go.mod", "composer.json", "gemfile", "pom.xml",
    "build.gradle", "settings.gradle", "docker-compose.yml", "docker-compose.yaml",
    ".gitignore",
}
LOCK_FILES = {
    "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lock", "bun.lockb",
    "poetry.lock", "uv.lock", "pipfile.lock", "cargo.lock", "go.sum", "composer.lock",
}
SENSITIVE_SUFFIXES = {".pem", ".key", ".p12", ".pfx", ".crt", ".cer", ".keystore"}


def _is_allowed_file(relative_path: str, file_size: int) -> bool:
    name = os.path.basename(relative_path).lower()
    parts = relative_path.replace("\\", "/").split("/")
    lower_parts = [part.lower() for part in parts]

    if file_size <= 0 or file_size > MAX_FILE_BYTES:
        return False
    if name in LOCK_FILES or name.startswith(".env"):
        return False
    if any(token in name for token in ("secret", "credential", "id_rsa", "id_ed25519")):
        return False
    if any(part in {".ssh", "secrets", "credentials", "certs", "certificates"} for part in lower_parts[:-1]):
        return False
    if os.path.splitext(name)[1] in SENSITIVE_SUFFIXES:
        return False
    if name not in IMPORTANT_FILENAMES and os.path.splitext(name)[1] not in SUPPORTED_EXTENSIONS:
        return False
    if any(part in IGNORED_DIRS for part in lower_parts[:-1]):
        return False
    return True


def _priority(relative_path: str):
    normalized = relative_path.replace("\\", "/")
    name = os.path.basename(normalized).lower()
    parts = normalized.lower().split("/")
    if name.startswith("readme"):
        rank = 0
    elif name in IMPORTANT_FILENAMES:
        rank = 1
    elif any(part in {"src", "app", "backend", "frontend", "lib", "services"} for part in parts[:-1]):
        rank = 2
    elif any(part in {"test", "tests", "__tests__", "spec"} for part in parts[:-1]):
        rank = 4
    else:
        rank = 3
    return rank, normalized.count("/"), normalized.lower()


def clone_repo(repo_url: str) -> dict:
    """
    Shallow-clones a public GitHub repository and extracts a bounded set of
    source/configuration files. Secrets, binaries, generated output and symlinks
    are excluded before any content is sent to an LLM.
    """
    with tempfile.TemporaryDirectory() as temp_dir:
        Repo.clone_from(
            repo_url,
            temp_dir,
            depth=1,
            single_branch=True,
            env={
                "GIT_TERMINAL_PROMPT": "0",
                "GIT_HTTP_LOW_SPEED_LIMIT": "1000",
                "GIT_HTTP_LOW_SPEED_TIME": "30",
            },
        )

        candidates = []
        for root, dirs, files in os.walk(temp_dir):
            dirs[:] = sorted(directory for directory in dirs if directory.lower() not in IGNORED_DIRS)
            for filename in files:
                file_path = os.path.join(root, filename)
                if os.path.islink(file_path):
                    continue
                rel_path = os.path.relpath(file_path, temp_dir)
                try:
                    file_size = os.path.getsize(file_path)
                except OSError:
                    continue
                if _is_allowed_file(rel_path, file_size):
                    candidates.append((rel_path, file_path, file_size))

        candidates.sort(key=lambda item: _priority(item[0]))
        repo_data = {}
        total_chars = 0
        for rel_path, file_path, _ in candidates:
            if len(repo_data) >= MAX_REPO_FILES or total_chars >= MAX_TOTAL_CHARS:
                break
            try:
                with open(file_path, "rb") as source:
                    raw_content = source.read(MAX_FILE_CHARS + 1)
                if b"\0" in raw_content:
                    continue
                content = raw_content.decode("utf-8", errors="replace")[:MAX_FILE_CHARS]
                remaining = MAX_TOTAL_CHARS - total_chars
                content = content[:remaining]
                if not content.strip():
                    continue
                normalized_path = rel_path.replace(os.sep, "/")
                repo_data[normalized_path] = content
                total_chars += len(content)
            except (OSError, UnicodeError):
                continue

    return repo_data

import os
import tempfile
from git import Repo

def clone_repo(repo_url: str) -> dict:
    """
    Clones the repository temporarily, reads text/code files,
    and automatically deletes the temp folder on completion.
    """
    repo_data = {}
    
    ignored_dirs = {'.git', 'node_modules', 'venv', '__pycache__', 'build', 'dist', '.next', '.idea', '.vscode'}
    ignored_extensions = ('.png', '.jpg', '.jpeg', '.gif', '.ico', '.pdf', '.zip', '.exe', '.svg', '.mp4', '.mp3', '.woff', '.ttf')

    with tempfile.TemporaryDirectory() as temp_dir:
        # Clone repository into temp directory
        Repo.clone_from(repo_url, temp_dir)

        # Walk through directory tree
        for root, dirs, files in os.walk(temp_dir):
            dirs[:] = [d for d in dirs if d not in ignored_dirs]

            for file in files:
                if file.endswith(ignored_extensions):
                    continue

                file_path = os.path.join(root, file)
                rel_path = os.path.relpath(file_path, temp_dir)

                try:
                    with open(file_path, 'r', encoding='utf-8', errors="ignore") as f:
                        # Limit to 12KB per file to avoid memory overflow on huge repos
                        content = f.read(12000)
                        repo_data[rel_path] = content
                except Exception:
                    continue # Skip non-UTF8 or binary files

    return repo_data
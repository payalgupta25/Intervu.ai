from git import Repo
import uuid
import os


def clone_repo(repo_url):
    folder_name = str(uuid.uuid4())

    clone_path = os.path.join(
        "temp_repos",
        folder_name
    )

    Repo.clone_from(
        repo_url,
        clone_path
    )

    return clone_path
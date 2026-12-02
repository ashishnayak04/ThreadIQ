"""Read public upstream metadata and source fingerprints; never download model weights."""

import concurrent.futures
import hashlib
import json
import urllib.error
import urllib.request
from pathlib import Path

REPOS = [
    "fashn-AI/fashn-vton-1.5", "fashn-AI/fashn-human-parser", "franciszzj/Leffa",
    "Zheng-Chong/CatVTON", "yisol/IDM-VTON", "VinAIResearch/SwiftTry",
    "Zheng-Chong/CatV2TON", "vivoCameraResearch/Magic-TryOn",
    "caoyushe/LiveVVT", "chenfengxu714/StreamDiffusionV2", "Drakit0/Try-On",
]
EXTRA = [
    "https://raw.githubusercontent.com/fashn-AI/fashn-vton-1.5/main/src/fashn_vton/pipeline.py",
    "https://raw.githubusercontent.com/fashn-AI/fashn-vton-1.5/main/src/fashn_vton/preprocessing/agnostic.py",
    "https://raw.githubusercontent.com/NVlabs/SegFormer/master/LICENSE",
    "https://huggingface.co/fashn-ai/fashn-vton-1.5/raw/main/README.md",
    "https://huggingface.co/franciszzj/Leffa/raw/main/README.md",
    "https://huggingface.co/zhengchong/CatVTON/raw/main/README.md",
    "https://huggingface.co/yisol/IDM-VTON/raw/main/README.md",
    "https://huggingface.co/zhengchong/CatV2TON/raw/main/README.md",
    "https://huggingface.co/NMHung/SwiftTry/raw/main/README.md",
]


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "ThreadIQ-research"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            content = response.read()
        return {"url": url, "status": 200, "sha256": hashlib.sha256(content).hexdigest(),
                "bytes": len(content)}, content
    except (urllib.error.URLError, TimeoutError) as error:
        return {"url": url, "error": str(error)}, None


def repository(name):
    result, content = fetch(f"https://api.github.com/repos/{name}")
    if content is None:
        return {"repository": name, "access": result}
    meta = json.loads(content)
    head_result, head_content = fetch(f"https://api.github.com/repos/{name}/commits/{meta['default_branch']}")
    sha = json.loads(head_content)["sha"] if head_content else meta["default_branch"]
    tree_result, tree_content = fetch(f"https://api.github.com/repos/{name}/git/trees/{sha}?recursive=1")
    paths = [item["path"] for item in json.loads(tree_content).get("tree", [])] if tree_content else []
    files = [p for p in paths if "/" not in p and (p.lower().startswith("license") or p.lower().startswith("readme"))]
    checks = []
    for path in files:
        check, _ = fetch(f"https://raw.githubusercontent.com/{name}/{sha}/{path}")
        checks.append(check)
    return {"repository": name, "sha": sha, "archived": meta["archived"], "pushed_at": meta["pushed_at"],
            "github_license_detection_not_clearance": meta.get("license"), "tree": tree_result,
            "root_files": [p for p in paths if "/" not in p], "files": checks, "head_access": head_result}


if __name__ == "__main__":
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        repositories = list(pool.map(repository, REPOS))
        sources = [result for result, _ in pool.map(fetch, EXTRA)]
    output = Path(__file__).resolve().parents[1] / "docs/research/live-mirror-recheck.json"
    output.write_text(json.dumps({"checked_on": "2026-12-02", "repositories": repositories, "sources": sources}, indent=2), encoding="utf-8")
    print(output)
    for repo in repositories:
        print(repo["repository"], repo.get("sha", repo.get("access")))

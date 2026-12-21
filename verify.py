"""Verify the public poll and reproduce summary statistics using only Python 3."""
import csv
import json
import re
import sys
from collections import Counter
from itertools import combinations
from pathlib import Path
from statistics import mean

ROOT = Path(__file__).resolve().parent
FILES = ("openai", "anthropic", "google", "ollama")
LEVELS = ("default", "off", "on", "none", "minimal", "low", "medium", "high", "xhigh", "max")
PREFIX = "window.ballots.push(..."
SUFFIX = ");\n"


def load():
    for provider in FILES:
        text = (ROOT / "data" / (provider + ".js")).read_text(encoding="utf-8")
        assert text.startswith(PREFIX) and text.endswith(SUFFIX)
        for model in json.loads(text[len(PREFIX):-len(SUFFIX)]):
            assert model["provider"].lower() == provider
            yield model


def verify(models):
    names, ids = set(), set()
    total = Counter()
    groups = {}
    firm = Counter()
    matched = []
    means = []
    records = []
    for model in models:
        key, name, table = model["id"], model["name"], model["settings"]
        assert key not in ids and name not in names and table
        ids.add(key)
        names.add(name)
        assert set(table) <= set(LEVELS)
        yes = {}
        votes = Counter()
        for level in LEVELS:
            if level not in table:
                continue
            rows = table[level]
            assert [r["round"] for r in rows] == list(range(1,21)), (key,level)
            for row in rows:
                assert set(row) == {"round", "verdict", "reply"}
                match = re.match(r"[\W_]*(yes|no|it depends)\b",row["reply"],re.I)
                assert match and match[1].lower().capitalize() == row["verdict"]
                records.append([model["provider"],key,name,level,str(row["round"]),row["verdict"],row["reply"]])
            labels = [r["verdict"] for r in rows]
            groups[key,level] = mean(x != y for x,y in combinations(labels,2))
            yes[level] = labels.count("Yes")
            votes.update(labels)
        firm[next(iter(votes)) if len(votes) == 1 else "Varied"] += 1
        total.update(votes)
        means.append(votes["Yes"]/sum(votes.values()))
        if {"low","medium","high"} <= yes.keys():
            matched.append(yes)
    assert len(ids) == 46 and len(groups) == 193 and len(records) == 3860
    assert len(matched) == 39
    assert "all.length!=="+str(len(records)) in (ROOT/"page.js").read_text(encoding="utf-8")
    print(len(ids), "releases,",len(groups),"model and setting combinations,",len(records),"replies")
    print("All verdicts",dict(total))
    print("Releases by consistency",dict(firm))
    print("Settings with more than one verdict",sum(p>0 for p in groups.values()))
    print("Mean pairwise disagreement within settings",format(mean(groups.values()),".2%"))
    print("Mean yes share with equal weight per release",format(mean(means),".2%"))
    for level in ("low","medium","high"):
        print(level, sum(v[level] for v in matched), "yes votes out of",20*len(matched))
    print("Most split settings",sorted(groups.items(), key=lambda p:-p[1])[:5])
    if len(sys.argv) > 1:
        with open(sys.argv[1], encoding="utf-8-sig", newline="") as f:
            saved = csv.reader(f)
            assert next(saved) == ["provider","id","model","effort","round","verdict","reply"]
            assert list(saved) == records
        print("CSV matches all individual replies.")


if __name__ == "__main__":
    verify(list(load()))

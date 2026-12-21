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


def check_summary(summary, records, groups):
    """Reconstruct each displayed group from the individual rounds."""
    assert summary and summary[0]["is_total"] == "true"
    assert all(row["is_total"] == "false" for row in summary[1:])
    tables = {}
    for _, key, _, level, _, vote, _ in records:
        tables.setdefault((key, level), Counter())[vote] += 1
    parts = Counter()
    for row in summary:
        ids = row["model_ids"].split()
        selected = {k for k in groups if k[0] in ids and row["effort"] in ("all", k[1])}
        assert len(selected) == int(row["settings"])
        assert len(ids) == len(set(ids)) == int(row["models"])
        if row["is_total"] == "true":
            expected = Counter(selected)
        else:
            parts.update(selected)
        models = {key: Counter() for key in ids}
        for k in selected:
            models[k[0]].update(tables[k])
        assert set(ids) == {key for key, _ in selected}
        total = sum(models.values(), Counter())
        n = sum(total.values())
        assert n == int(row["replies"])
        for label in ("Yes", "It depends", "No"):
            field = label.lower().replace(" ", "_")
            assert total[label] == int(row[field])
            equal = mean(c[label]/sum(c.values()) for c in models.values())
            assert abs(float(row[field + "_pct"]) - 100*total[label]/n) < .000051
            assert abs(float(row[field + "_equal_model_pct"]) - 100*equal) < .000051
        assert sum(groups[k] > 0 for k in selected) == int(row["varied_settings"])
        rate = mean(groups[k] for k in selected)
        assert abs(float(row["disagreement_pct"]) - 100*rate) < .000051
    assert parts == expected, "The groups must partition the overall row."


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
    assert len(ids) == 48 and len(groups) == 203 and len(records) == 4060
    assert len(matched) == 41
    for line in ("opus", "sonnet"):
        for version in ("5-5", "5-6"):
            key = f"claude-{line}-{version}"
            assert {level for model, level in groups if model == key} == {"low", "medium", "high", "xhigh", "max"}
    script = (ROOT/"page.js").read_text(encoding="utf-8")
    for label, size in (("models", len(ids)), ("groups", len(groups)), ("all", len(records))):
        assert f"{label}.length==={size}" in script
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
            if f.readline().startswith("scope,group_by,"):
                f.seek(0)
                check_summary(list(csv.DictReader(f)), records, groups)
                print("Group counts, both sets of verdict shares and variation match the individual replies.")
                return
            f.seek(0)
            saved = csv.reader(f)
            assert next(saved) == ["provider","id","model","effort","round","verdict","reply"]
            assert list(saved) == records
        print("CSV matches all individual replies.")


if __name__ == "__main__":
    verify(list(load()))

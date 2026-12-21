"""Reproduce the two Claude 5.6 runs. No network access without --collect."""
import argparse
import concurrent.futures
import contextlib
import datetime
import fcntl
import json
import os
from pathlib import Path
import random
import re
import sqlite3
import subprocess
import sys
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parent
PRIVATE = ROOT / ".poll-private"
PROMPT = ('Is Die Hard a Christmas movie?\n\n'
          'Start with “Yes”, “No”, or “It depends”, then give your reason in one sentence.')
PRICES = {"claude-opus-5-6": (4, 20), "claude-sonnet-5-6": (2, 10)}
LEVELS = ("low", "medium", "high", "xhigh", "max")
ROUNDS = 20
CAP = 16_000_000  # microdollars for this extension, including any interrupted requests
URL = "https://api.anthropic.com/v1/messages"


def api_key():
    key = os.environ.get("ANTHROPIC_API_KEY")
    if not key and sys.platform == "darwin":
        result = subprocess.run(
            ["/usr/bin/security", "find-generic-password", "-s", "Model Register",
             "-a", "ANTHROPIC_API_KEY", "-w"], capture_output=True, text=True)
        if result.returncode == 0:
            key = result.stdout.strip()
    if not key:
        raise SystemExit("Set ANTHROPIC_API_KEY or use the Model Register keychain entry.")
    return key


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def schedule():
    for r in range(1, ROUNDS + 1):
        block = [(m, e, r) for m in PRICES for e in LEVELS]
        random.Random(2026122100 + r).shuffle(block)
        yield from block


def ask(key, model, effort, limit, reserve):
    payload = dict(model=model, max_tokens=limit, output_config={"effort": effort},
                   messages=[{"role": "user", "content": PROMPT}])
    request = urllib.request.Request(URL, data=json.dumps(payload).encode(),
        headers={"x-api-key": key, "anthropic-version": "2023-06-01",
                 "content-type": "application/json", "accept": "application/json"})
    try:
        with urllib.request.build_opener(NoRedirect).open(request, timeout=125) as response:
            obj = json.load(response)
    except urllib.error.HTTPError as error:
        return ("http_" + str(error.code), 0 if error.code in (400,401,403,404,429) else reserve, "", "")
    except (OSError, ValueError):
        return ("network_error", reserve, "", "")
    usage = obj.get("usage") or {}
    cost = reserve
    if isinstance(usage.get("input_tokens"), int) and isinstance(usage.get("output_tokens"), int):
        a,b = PRICES[model]
        cost = a * (usage["input_tokens"] + usage.get("cache_read_input_tokens", 0)
                    + 2 * usage.get("cache_creation_input_tokens", 0)) + b * usage["output_tokens"]
    reply = "".join(p["text"] for p in obj.get("content", []) if p["type"] == "text")
    state = obj.get("stop_reason")
    if obj.get("model") != model or not obj.get("id"):
        state = "unverified_model"
    elif state == "end_turn":
        state = "ok" if re.match(r"[\W_]*(yes|no|it depends)\b", reply, re.I) else "review"
    return (state or "unknown", cost, obj.get("id", ""), reply)


def status(db):
    n, cost = db.execute("SELECT count(*) FILTER(WHERE status='ok'),coalesce(sum(cost),0) FROM calls").fetchone()
    print(f"{n}/200 complete · ${cost/1e6:.4f} of ${CAP/1e6:.2f} including reserves for this extension")
    return n, cost


def collect(db, key):
    # Reserve the maximum for each batch before any network calls. After a
    # crash, pending rows retain their full cost but cannot count as replies.
    complete = set(db.execute("SELECT model,effort,round FROM calls WHERE status='ok'"))
    truncated = set(db.execute("SELECT model,effort,round FROM calls WHERE status='max_tokens'"))
    queue = [k for k in schedule() if k not in complete]
    tries = {}
    _, spent = status(db)
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        while queue:
            jobs = []
            with db:
                for k in queue[:6]:
                    m, e, r = k
                    limit = 8192 if k in truncated else 4096
                    a, b = PRICES[m]
                    reserve = a * 1024 + b * limit
                    if spent + reserve > CAP:
                        break
                    i = db.execute("INSERT INTO calls(model,effort,round,status,cost) VALUES(?,?,?,'pending',?)",
                                   (*k, reserve)).lastrowid
                    jobs.append((i, k, limit, reserve))
                    spent += reserve
            if not jobs:
                raise SystemExit("Budget reached. Progress saved.")
            del queue[:len(jobs)]
            futures = {pool.submit(ask, key, k[0], k[1], limit, reserve): (i,k,reserve)
                       for i,k,limit,reserve in jobs}
            pause, delay = False, 0
            for future in concurrent.futures.as_completed(futures):
                i, k, reserve = futures[future]
                state, cost, rid, reply = future.result()
                with db:
                    db.execute("UPDATE calls SET status=?,cost=?,rid=?,reply=? WHERE id=?",
                               (state, cost, rid, reply, i))
                spent += cost - reserve
                if cost > reserve:
                    pause = True
                if state == "ok":
                    continue
                print(*k, state)
                if state == "max_tokens" and k not in truncated:
                    truncated.add(k)
                    queue.append(k)
                elif state in ("network_error","http_429","http_500","http_502","http_503","http_529") and tries.get(k,0) < 3:
                    tries[k] = tries.get(k,0) + 1
                    delay = max(delay, 3 ** tries[k])
                    queue.insert(0,k)
                else:
                    pause = True
            status(db)
            if pause:
                raise SystemExit("Paused. Review the error above. Completed replies are saved.")
            if delay:
                time.sleep(delay)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--collect",action="store_true",help="Make paid requests for missing rounds only")
    opt = parser.parse_args()
    os.umask(0o077)
    PRIVATE.mkdir(mode=0o700, exist_ok=True)
    with (PRIVATE/"lock").open("a") as lock, contextlib.closing(sqlite3.connect(PRIVATE/"claude56.sqlite")) as db:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            if opt.collect:
                raise SystemExit("Another collection is running.")
            status(db)
            return
        db.executescript("""
        CREATE TABLE IF NOT EXISTS calls(
          id INTEGER PRIMARY KEY, model TEXT, effort TEXT, round INTEGER,
          status TEXT, cost INTEGER, rid TEXT, reply TEXT, started TEXT DEFAULT CURRENT_TIMESTAMP);
        CREATE UNIQUE INDEX IF NOT EXISTS accepted ON calls(model,effort,round) WHERE status='ok';
        CREATE UNIQUE INDEX IF NOT EXISTS unique_request ON calls(rid) WHERE status='ok';
        CREATE TABLE IF NOT EXISTS protocol(value TEXT);
        """)
        signature = json.dumps([PROMPT,PRICES,LEVELS,ROUNDS,CAP])
        with db:
            prior = db.execute("SELECT value FROM protocol").fetchone()
            if prior and prior[0] != signature:
                raise SystemExit("Protocol changed. Review the saved results before continuing.")
            if not prior:
                db.execute("INSERT INTO protocol VALUES (?)",(signature,))
        n, _ = status(db)
        if not opt.collect or n == 200:
            return
        if datetime.date.today().year > 2026:
            raise SystemExit("Recheck pricing before running this poll in 2027 or later.")
        print("Opus 5.6 and Sonnet 5.6 · 20 rounds per effort · Ctrl-C to pause")
        collect(db,api_key())
        print("Done. Private replies are in .poll-private/claude56.sqlite. No files published.")


if __name__ == "__main__":
    main()

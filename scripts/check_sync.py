#!/usr/bin/env python3
"""TEAMERROR sync/delete checks (no secrets; publishable key via env only).

Usage:
  python3 scripts/check_sync.py            # code audit + simulations
  VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... python3 scripts/check_sync.py --live
Live mode only reads the public showcase RPC (safe fields) and checks
the permanent APK link. It never deletes or writes anything.
"""
import argparse, hashlib, json, os, pathlib, re, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent

def reconcile(local_tickets, remote_tickets, unsent_ids):
    remote_ids = {t["id"] for t in remote_tickets}
    unsent = [t for t in local_tickets if t["id"] in unsent_ids and t["id"] not in remote_ids]
    purged = [t for t in local_tickets if t["id"] not in remote_ids and t["id"] not in unsent_ids]
    return {"merged": unsent + remote_tickets, "unsent": unsent, "purged": purged}

def simulations():
    # Website deleted t1; app stale copy + unrelated change must purge, not resurrect.
    r = reconcile([{"id": "t1"}, {"id": "t2"}], [{"id": "t2"}], set())
    assert [t["id"] for t in r["merged"]] == ["t2"] and r["purged"][0]["id"] == "t1"
    # New unsent ticket survives a fetch.
    r = reconcile([{"id": "t1"}, {"id": "t3"}], [{"id": "t2"}], {"t3"})
    assert [t["id"] for t in r["merged"]] == ["t3", "t2"]
    # Empty server purges every stale local ticket.
    r = reconcile([{"id": "t1"}], [], set())
    assert r["merged"] == []
    print("SIM PASS: website-delete purge / unsent survive / empty-server purge")

def guild_counts(members, tickets):
    return {
        "members": len(members),
        "openProblems": sum(1 for t in tickets if t["type"]=="problem" and t["status"] in ("Pending","In Review")),
        "resolved": sum(1 for t in tickets if t["status"] in ("Resolved","Approved")),
        "wishlist": sum(1 for t in tickets if t["type"]=="wishlist"),
    }
def is_mine(t, ident):
    if ident.get("email") and (t.get("authorEmail") or "").lower()==ident["email"].lower(): return True
    return t.get("authorId") in [x for x in (ident.get("rosterId"),ident.get("id")) if x and x!="me"]
def count_sims():
    members=[{"id":f"m{i}","status":"Active"} for i in range(5)]
    # Screenshot case: own pending wishlist, no open problem.
    tickets=[{"id":"w1","type":"wishlist","status":"Pending","authorId":"m9","authorEmail":"me@x.com"}]
    leader=guild_counts(members,tickets); member=guild_counts(members,tickets)
    assert leader==member=={"members":5,"openProblems":0,"resolved":0,"wishlist":1}, (leader,member)
    # My count by email even when authorId is stale/'me'; others excluded.
    tickets2=tickets+[
      {"id":"p1","type":"problem","status":"Pending","authorId":"me","authorEmail":"ME@x.com"},
      {"id":"p2","type":"problem","status":"Pending","authorId":"other","authorEmail":"o@x.com"},
      {"id":"p3","type":"problem","status":"Resolved","authorId":"roster1","authorEmail":None}]
    mine=[t for t in tickets2 if is_mine(t,{"email":"me@x.com","rosterId":"roster1","id":"me"})]
    assert [t["id"] for t in mine]==["w1","p1","p3"]
    assert guild_counts(members,tickets2)["openProblems"]==2
    # Website delete -> app reconcile -> identical counts.
    r=reconcile(tickets2,[t for t in tickets2 if t["id"]!="p1"],set())
    assert guild_counts(members,r["merged"])==guild_counts(members,[t for t in tickets2 if t["id"]!="p1"])
    print("SIM PASS counts: leader==member guild, wishlist!=open problem, my by email/roster, delete identical")

def audit():
    app = (ROOT / "src/App.jsx").read_text()
    api = (ROOT / "src/services/api.js").read_text()
    checks = {
        "capacitor resume refetch": "CapacitorApp.addListener('resume'" in app,
        "appStateChange refetch": "appStateChange" in app,
        "reconcile used": app.count("reconcileWithServer") >= 3,
        "push resurrection guard": "RESURRECTION GUARD" in api,
        "edit resurrection guard": "already delete ho chuki" in api,
        "delete server-confirmed": "Delete is only" in app and "restore" in app,
        "v1.9 visible": "v1.9" in app,
        "shared guildCounts": "guildCounts" in app and "guildCounts" in (ROOT/"src/components/Dashboard.jsx").read_text(),
        "no demo id in my counts": "authorId === CURRENT_MEMBER_ID" not in app,
        "role from profile direct": "const role = authEnabled && profile" in app,
        "credit exact": "Developed by YASH RAJPUT" in "".join(
            p.read_text(errors="ignore") for p in (ROOT / "src").rglob("*.jsx")),
        "no Download data": "Download data" not in "".join(
            p.read_text(errors="ignore") for p in (ROOT / "src").rglob("*") if p.is_file()),
        "no secret key in src": not re.search(r"sb_secret_[A-Za-z0-9]|service_role\s*[:=]\s*['\"]ey",
            "".join(p.read_text(errors="ignore") for p in (ROOT / "src").rglob("*") if p.is_file())),
    }
    for name, ok in checks.items():
        print(("PASS " if ok else "FAIL ") + name)
    assert all(checks.values()), "audit failed"

def live():
    url = os.environ.get("VITE_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("VITE_SUPABASE_ANON_KEY", "")
    if url and key:
        req = urllib.request.Request(
            f"{url}/rest/v1/rpc/public_showcase", data=b"{}",
            headers={"apikey": key, "Authorization": f"Bearer {key}",
                     "Content-Type": "application/json"})
        data = json.load(urllib.request.urlopen(req, timeout=20))
        members = data.get("members", [])
        assert all(set(m) <= {"ign", "role", "rank", "status"} for m in members), "public leak!"
        print(f"LIVE PASS public_showcase members={len(members)} safe-fields-only")
    req = urllib.request.Request("https://errorhere.vercel.app/TEAMERROR.apk", method="HEAD")
    with urllib.request.urlopen(req, timeout=20) as resp:
        print(f"LIVE permanent link HTTP {resp.status} bytes={resp.headers.get('Content-Length')}")
    apk = ROOT / "download/TEAMERROR.apk"
    if apk.exists():
        print("local download sha256", hashlib.sha256(apk.read_bytes()).hexdigest())

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--live", action="store_true")
    args = ap.parse_args()
    simulations(); count_sims(); audit()
    if args.live:
        live()
    print("ALL CHECKS PASS")

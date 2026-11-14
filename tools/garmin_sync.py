#!/usr/bin/env python3
"""Garmin-Aktivitäten in den Sync-Gist der Trainingsplan-App schreiben.

Aufruf:  python3 tools/garmin_sync.py <aktivitaeten.json>

<aktivitaeten.json> ist eine Liste von Garmin-Aktivitäten, wie sie der
Garmin-Connector liefert (garmin_search_activities). Es reichen die Felder
activityId, activityName, startTimeLocal, activityType.typeKey,
activityType.parentTypeId, duration (s), distance (m), avgPower, averageHR.

Ist der Sync-Speicher verschlüsselt, liest das Skript das Passwort aus dem
macOS-Schlüsselbund. Einmalig hinterlegen mit:

         python3 tools/garmin_sync.py --set-password

(es öffnet sich ein Eingabefenster; das Passwort landet nur im Schlüsselbund).

Das Skript fasst sie pro Tag zusammen und schreibt sie unter "garmin" in den
privaten Gist "trainingsplan-sync (Trainingsplan App)". Die App hakt damit
Rad- und Laufeinheiten automatisch ab. Es ersetzt nur Tage, die in der Liste
vorkommen, und schreibt nur, wenn sich etwas geändert hat. Alles andere im
Gist (Einträge, Gewichte, Plananpassungen) bleibt unverändert.
"""
import base64
import hashlib
import hmac
import json
import os
import pty
import subprocess
import sys
import time

GH = os.path.expanduser("~/.local/bin/gh")
DESC = "trainingsplan-sync (Trainingsplan App)"
FILE = "trainingsplan-data.json"

BIKE_PARENT, RUN_PARENT = 2, 17
BIKE_KEYS = ("cycling", "biking", "virtual_ride", "bmx")
RUN_KEYS = ("running",)


KEYCHAIN_SERVICE = "trainingsplan-sync"
KEYCHAIN_ACCOUNT = "trainingsplan"
ENC_TAG = b"trainingsplan-enc-v1"
ENC_ITER = 200000

# --- AES-256 (encryption direction only; CTR mode needs nothing else). Same scheme as in app.js:
# PBKDF2-SHA256 -> 32 bytes AES key + 32 bytes MAC key, AES-256-CTR, HMAC-SHA256 over tag|salt|iv|ciphertext.


def _build_sbox():
    p = q = 1
    box = [0] * 256
    while True:
        p = p ^ ((p << 1) & 0xFF) ^ (0x1B if p & 0x80 else 0)
        q ^= q << 1
        q ^= q << 2
        q ^= q << 4
        q &= 0xFF
        if q & 0x80:
            q ^= 0x09
        x = q ^ ((q << 1 | q >> 7) & 0xFF) ^ ((q << 2 | q >> 6) & 0xFF) ^ ((q << 3 | q >> 5) & 0xFF) ^ ((q << 4 | q >> 4) & 0xFF)
        box[p] = (x ^ 0x63) & 0xFF
        if p == 1:
            break
    box[0] = 0x63
    return box


SBOX = _build_sbox()


def _xt(a):
    return ((a << 1) ^ 0x1B) & 0xFF if a & 0x80 else a << 1


def _expand_key(key):
    w = [list(key[i:i + 4]) for i in range(0, 32, 4)]
    rcon = 1
    for i in range(8, 60):
        t = list(w[i - 1])
        if i % 8 == 0:
            t = [SBOX[t[1]] ^ rcon, SBOX[t[2]], SBOX[t[3]], SBOX[t[0]]]
            rcon = _xt(rcon)
        elif i % 8 == 4:
            t = [SBOX[b] for b in t]
        w.append([w[i - 8][j] ^ t[j] for j in range(4)])
    return [sum(w[r * 4:r * 4 + 4], []) for r in range(15)]


def _encrypt_block(rk, block):
    s = [block[i] ^ rk[0][i] for i in range(16)]
    for rnd in range(1, 15):
        s = [SBOX[b] for b in s]
        s = [s[(i + 4 * (i % 4)) % 16] for i in range(16)]  # ShiftRows (column-major state)
        if rnd < 14:
            m = []
            for c in range(0, 16, 4):
                a = s[c:c + 4]
                t = a[0] ^ a[1] ^ a[2] ^ a[3]
                m += [a[j] ^ t ^ _xt(a[j] ^ a[(j + 1) % 4]) for j in range(4)]
            s = m
        s = [s[i] ^ rk[rnd][i] for i in range(16)]
    return bytes(s)


def aes256_ctr(key, iv, data):
    """iv: 16 bytes, the last 4 are a big-endian block counter (as WebCrypto AES-CTR with length 32)."""
    rk = _expand_key(key)
    head, ctr = iv[:12], int.from_bytes(iv[12:], "big")
    out = bytearray()
    for off in range(0, len(data), 16):
        ks = _encrypt_block(rk, head + ((ctr + off // 16) & 0xFFFFFFFF).to_bytes(4, "big"))
        out += bytes(a ^ b for a, b in zip(data[off:off + 16], ks))
    return bytes(out)


def _keys(password, salt, iterations):
    k = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations, 64)
    return k[:32], k[32:]


def unseal(env, password):
    iterations = int(env.get("iter") or 0)
    if not 100000 <= iterations <= 5000000:
        sys.exit("Verschlüsselter Sync-Speicher hat ein unbekanntes Format.")
    salt, iv, ct, mac = (base64.b64decode(env[k]) for k in ("salt", "iv", "ct", "mac"))
    aes_key, mac_key = _keys(password, salt, iterations)
    if not hmac.compare_digest(mac, hmac.new(mac_key, ENC_TAG + salt + iv + ct, hashlib.sha256).digest()):
        sys.exit("Das Passwort im Schlüsselbund passt nicht zum Sync-Speicher. Neu setzen: python3 tools/garmin_sync.py --set-password")
    return aes256_ctr(aes_key, iv, ct).decode("utf-8")


def seal(text, password, salt):
    iv = os.urandom(12) + b"\x00\x00\x00\x00"
    aes_key, mac_key = _keys(password, salt, ENC_ITER)
    ct = aes256_ctr(aes_key, iv, text.encode("utf-8"))
    mac = hmac.new(mac_key, ENC_TAG + salt + iv + ct, hashlib.sha256).digest()
    b = lambda x: base64.b64encode(x).decode("ascii")
    return {"app": "trainingsplan", "enc": 1, "kdf": "PBKDF2-SHA256", "iter": ENC_ITER, "salt": b(salt), "iv": b(iv), "ct": b(ct), "mac": b(mac)}


def keychain_get(service=KEYCHAIN_SERVICE):
    r = subprocess.run(["/usr/bin/security", "find-generic-password", "-a", KEYCHAIN_ACCOUNT, "-s", service, "-w"], capture_output=True, text=True)
    if r.returncode != 0:
        return None
    try:  # stored hex-encoded, so umlauts and symbols survive the keychain tool unchanged
        return bytes.fromhex(r.stdout.strip()).decode("utf-8")
    except ValueError:
        return None


def keychain_set(password, service=KEYCHAIN_SERVICE):
    """Store the password without putting it on a command line: `security ... -w` asks on a terminal, which we provide."""
    pid, fd = pty.fork()
    if pid == 0:
        os.execv("/usr/bin/security", ["security", "add-generic-password", "-U", "-a", KEYCHAIN_ACCOUNT, "-s", service, "-w"])
    try:
        for _ in range(2):  # "password data for new item:" and "retype ..."
            buf = b""
            while not buf.rstrip().endswith(b":"):
                chunk = os.read(fd, 1024)
                if not chunk:
                    break
                buf += chunk
            os.write(fd, password.encode("utf-8").hex().encode("ascii") + b"\n")
        while True:
            try:
                if not os.read(fd, 1024):
                    break
            except OSError:
                break
    finally:
        _, status = os.waitpid(pid, 0)
        os.close(fd)
    return os.waitstatus_to_exitcode(status) == 0


def set_password():
    script = ('display dialog "Passwort für die Verschlüsselung des Trainingsplan-Sync (dasselbe wie in der App):" '
              'default answer "" with hidden answer with title "Trainingsplan" buttons {"Abbrechen", "Speichern"} default button 2 cancel button 1')
    r = subprocess.run(["/usr/bin/osascript", "-e", script, "-e", "text returned of result"], capture_output=True, text=True)
    pw = r.stdout.rstrip("\n")
    if r.returncode != 0 or not pw:
        sys.exit("Abgebrochen, nichts gespeichert.")
    if "\n" in pw or len(pw) < 12:
        sys.exit("Das Passwort braucht mindestens 12 Zeichen. Nichts gespeichert.")
    if not keychain_set(pw) or keychain_get() != pw:
        sys.exit("Speichern im Schlüsselbund fehlgeschlagen.")
    print("Passwort im Schlüsselbund gespeichert.")


def gh(*args, stdin=None):
    r = subprocess.run([GH, *args], input=stdin, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit(f"gh {' '.join(args[:3])} fehlgeschlagen: {r.stderr.strip()}")
    return r.stdout


def kind_of(t):
    key = (t.get("typeKey") or "").lower()
    parent = t.get("parentTypeId")
    if parent == BIKE_PARENT or any(k in key for k in BIKE_KEYS):
        return "bike"
    if parent == RUN_PARENT or any(k in key for k in RUN_KEYS):
        return "run"
    return "other"


def compact(a):
    t = a.get("activityType") or {}
    out = {
        "id": a.get("activityId"),
        "kind": kind_of(t),
        "type": t.get("typeKey") or "",
        "name": (a.get("activityName") or "").replace("​", "").strip(),
        "start": (a.get("startTimeLocal") or "")[11:16],
        "min": round((a.get("duration") or 0) / 60, 1),
    }
    if a.get("distance"):
        out["km"] = round(a["distance"] / 1000, 2)
    if a.get("avgPower"):
        out["w"] = round(a["avgPower"])
    if a.get("averageHR"):
        out["hr"] = round(a["averageHR"])
    return out


def main():
    if len(sys.argv) == 2 and sys.argv[1] == "--set-password":
        return set_password()
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    acts = json.load(open(sys.argv[1], encoding="utf-8"))
    if isinstance(acts, dict):
        acts = acts.get("activities") or acts.get("items") or []
    by_day = {}
    for a in acts:
        day = (a.get("startTimeLocal") or "")[:10]
        if len(day) == 10:
            by_day.setdefault(day, []).append(compact(a))
    for day in by_day:
        by_day[day].sort(key=lambda x: x["start"])

    gists = json.loads(gh("api", "gists?per_page=100"))
    gist = next((g for g in gists if g.get("description") == DESC and FILE in (g.get("files") or {})), None)
    if not gist:
        sys.exit("Sync-Gist nicht gefunden. Ist der Geräte-Sync in der App eingerichtet?")
    stored = json.loads(gh("api", f"gists/{gist['id']}", "--jq", f'.files["{FILE}"].content') or "{}")
    password = salt = None
    if stored.get("enc") == 1:
        password = keychain_get()
        if not password:
            sys.exit("Der Sync-Speicher ist verschlüsselt. Passwort einmalig hinterlegen: python3 tools/garmin_sync.py --set-password")
        content = json.loads(unseal(stored, password))
        salt = base64.b64decode(stored["salt"])
    else:
        content = stored

    garmin = content.setdefault("garmin", {})
    now = int(time.time() * 1000)
    changed = []
    for day, day_acts in sorted(by_day.items()):
        old = (garmin.get(day) or {}).get("acts")
        if old != day_acts:
            garmin[day] = {"acts": day_acts, "u": now}
            changed.append(day)

    if not changed:
        print(f"Keine Änderungen. {len(acts)} Aktivitäten an {len(by_day)} Tagen geprüft.")
        return
    text = json.dumps(content, ensure_ascii=False)
    if password:
        text = json.dumps(seal(text, password, salt))
    body = json.dumps({"files": {FILE: {"content": text}}}, ensure_ascii=False)
    gh("api", "-X", "PATCH", f"gists/{gist['id']}", "--input", "-", stdin=body)
    for day in changed:
        names = ", ".join(f"{a['type']} {a['min']:.0f} min" for a in garmin[day]["acts"])
        print(f"{day}: {names}")
    print(f"{len(changed)} Tag(e) aktualisiert.")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
Konvertiert free-exercise-db (873 Übungen, Public Domain) in das
Format der App. Ausgabe: lib/exercises.json

Quelle:  https://github.com/yuhonas/free-exercise-db
Lizenz:  Public Domain (Unlicense)
Bilder:  je Übung zwei Fotos (Start- und Endposition) einer echten Person
         -> in der App als Zwei-Phasen-Animation überblendet
"""
import json, re, sys

SRC = "exdb.json"
OUT = "last-app/lib/exercises.json"

# Muskel-Vokabular des Datensatzes -> unser Schlüssel + deutsches Label
MUSCLE = {
    "abdominals": ("abs", "Bauchmuskulatur", "core"),
    "abductors":  ("abductors", "Abduktoren", "leg"),
    "adductors":  ("adductors", "Adduktoren", "leg"),
    "biceps":     ("biceps", "Bizeps", "arm"),
    "calves":     ("calves", "Waden", "leg"),
    "chest":      ("chest", "Brust", "torso"),
    "forearms":   ("forearms", "Unterarme", "arm"),
    "glutes":     ("glutes", "Gesäß", "leg"),
    "hamstrings": ("hamstrings", "Beinbeuger", "leg"),
    "lats":       ("lats", "Latissimus", "torso"),
    "lower back": ("lower_back", "Unterer Rücken", "torso"),
    "middle back":("mid_back", "Oberer Rücken", "torso"),
    "neck":       ("neck", "Nacken", "torso"),
    "quadriceps": ("quads", "Quadrizeps", "leg"),
    "shoulders":  ("shoulders", "Schultern", "shoulder"),
    "traps":      ("traps", "Trapez", "torso"),
    "triceps":    ("triceps", "Trizeps", "arm"),
}

EQUIP = {
    "barbell":       ("barbell", "Langhantel", 2.5),
    "dumbbell":      ("dumbbell", "Kurzhantel", 2.0),
    "machine":       ("machine", "Maschine", 5.0),
    "cable":         ("cable", "Kabelzug", 2.5),
    "body only":     ("bodyweight", "Körpergewicht", 2.5),
    "kettlebells":   ("kettlebell", "Kettlebell", 4.0),
    "bands":         ("band", "Band", 0.0),
    "e-z curl bar":  ("ezbar", "SZ-Stange", 2.5),
    "exercise ball": ("ball", "Gymnastikball", 0.0),
    "medicine ball": ("medball", "Medizinball", 1.0),
    "foam roll":     ("foamroll", "Faszienrolle", 0.0),
    "other":         ("other", "Sonstiges", 2.5),
    "None":          ("none", "Ohne Gerät", 0.0),
}

CATEGORY = {
    "strength": "strength", "stretching": "stretch", "cardio": "cardio",
    "plyometrics": "plyo", "powerlifting": "strength",
    "olympic weightlifting": "olympic", "strongman": "strength",
}

CDN = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/"

def slug(name):
    s = name.lower()
    s = s.replace("ß", "ss").replace("/", "-")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s

def metric(ex, eq_key):
    """Wie wird dieser Satz gemessen?"""
    if CATEGORY.get(ex.get("category")) == "stretch":
        return "duration"
    if eq_key in ("bodyweight", "none", "band", "foamroll", "ball"):
        return "reps"
    return "weight_reps"

def main():
    raw = json.load(open(SRC))
    out, seen = [], set()

    for ex in raw:
        eq_raw = str(ex.get("equipment"))
        eq_key, eq_label, inc = EQUIP.get(eq_raw, EQUIP["other"])
        s = slug(ex["name"])
        if s in seen:
            continue
        seen.add(s)

        prim = [MUSCLE[m][0] for m in ex.get("primaryMuscles", []) if m in MUSCLE]
        sec  = [MUSCLE[m][0] for m in ex.get("secondaryMuscles", []) if m in MUSCLE]

        out.append({
            "id": s,
            "name": ex["name"],
            "equipment": eq_key,
            "category": CATEGORY.get(ex.get("category"), "strength"),
            "mechanic": ex.get("mechanic") or "compound",
            "level": ex.get("level") or "intermediate",
            "force": ex.get("force"),
            "metric": metric(ex, eq_key),
            "increment": inc,
            "primary": prim,
            "secondary": sec,
            "steps": ex.get("instructions", []),
            "images": [CDN + p for p in ex.get("images", [])],
        })

    out.sort(key=lambda x: x["name"])

    registry = {
        "muscles": {v[0]: {"label": v[1], "area": v[2]} for v in MUSCLE.values()},
        "equipment": {v[0]: {"label": v[1], "increment": v[2]} for v in EQUIP.values()},
        "exercises": out,
        "source": {
            "name": "free-exercise-db",
            "url": "https://github.com/yuhonas/free-exercise-db",
            "license": "Public Domain (Unlicense)",
        },
    }

    json.dump(registry, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))

    print(f"{len(out)} Übungen geschrieben -> {OUT}")
    print(f"  mit Bildern:      {sum(1 for x in out if x['images'])}")
    print(f"  mit Anleitung:    {sum(1 for x in out if x['steps'])}")
    print(f"  Muskelgruppen:    {len(registry['muscles'])}")
    print(f"  Equipment-Typen:  {len(registry['equipment'])}")
    print()
    by_eq = {}
    for x in out:
        by_eq[x["equipment"]] = by_eq.get(x["equipment"], 0) + 1
    for k, n in sorted(by_eq.items(), key=lambda kv: -kv[1]):
        print(f"  {registry['equipment'][k]['label']:<16} {n}")

if __name__ == "__main__":
    main()
